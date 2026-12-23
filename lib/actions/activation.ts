"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { auth, MIN_PASSWORD_LENGTH } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hashInviteToken, lookupInvitation } from "@/lib/invitations";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

export type ActivationState = { error: string | null };

const MAX_PASSWORD_LENGTH = 128;

const STATUS_MESSAGES: Record<string, string> = {
  invalid: "El enlace de activación no es válido.",
  expired: "El enlace de activación venció. Pide al administrador una nueva invitación.",
  used: "Este enlace ya fue usado. Inicia sesión con tu cuenta.",
  revoked: "Esta invitación fue anulada. Pide al administrador una nueva invitación.",
  user_exists: "Ya existe una cuenta con este correo. Inicia sesión.",
};

/** Public action: activates an invited account. Validates everything server-side. */
export async function activateAccount(_prev: ActivationState, formData: FormData): Promise<ActivationState> {
  const ip = await getClientIp();
  // 10 attempts per 15 minutes per IP (in-memory, per instance; see lib/rate-limit.ts).
  const limit = rateLimit(`activate:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.ok) return { error: "Demasiados intentos. Espera unos minutos e inténtalo de nuevo." };

  const token = formData.get("token");
  const password = formData.get("password");
  const confirm = formData.get("confirm");
  if (typeof token !== "string" || typeof password !== "string" || typeof confirm !== "string") {
    return { error: "Solicitud no válida." };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.` };
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return { error: `La contraseña no puede tener más de ${MAX_PASSWORD_LENGTH} caracteres.` };
  }
  if (password !== confirm) return { error: "Las contraseñas no coinciden." };

  const lookup = await lookupInvitation(token);
  if (lookup.status !== "valid") return { error: STATUS_MESSAGES[lookup.status] };
  const { invitation } = lookup;

  // Hash with better-auth's configured hasher so sign-in/email can verify it.
  const ctx = await auth.$context;
  const passwordHash = await ctx.password.hash(password);
  const userId = ctx.generateId({ model: "user" }) || randomUUID();
  const accountId = ctx.generateId({ model: "account" }) || randomUUID();
  const now = new Date();

  try {
    await prisma.$transaction(async (tx) => {
      // Atomic single-use claim: only one request can flip acceptedAt.
      const claimed = await tx.invitation.updateMany({
        where: {
          id: invitation.id,
          tokenHash: hashInviteToken(token),
          acceptedAt: null,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: { acceptedAt: now },
      });
      if (claimed.count !== 1) throw new ActivationError("used");

      const existing = await tx.user.findFirst({
        where: { email: { equals: invitation.email, mode: "insensitive" } },
        select: { id: true },
      });
      if (existing) throw new ActivationError("user_exists");

      await tx.user.create({
        data: {
          id: userId,
          name: invitation.name,
          email: invitation.email,
          emailVerified: true,
          role: invitation.role,
        },
      });
      await tx.account.create({
        data: {
          id: accountId,
          accountId: userId,
          providerId: "credential",
          userId,
          password: passwordHash,
        },
      });
    });
  } catch (err) {
    if (err instanceof ActivationError) return { error: STATUS_MESSAGES[err.status] };
    // Unique violation on email (concurrent creation) or any DB error.
    console.error("[ACTIVATION] Failed:", err instanceof Error ? err.message : err);
    return { error: "No se pudo activar la cuenta. Inténtalo de nuevo." };
  }

  redirect("/login?activada=1");
}

class ActivationError extends Error {
  constructor(public status: "used" | "user_exists") {
    super(status);
  }
}
