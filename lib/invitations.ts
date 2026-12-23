// Server-only helpers for invitation tokens.
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

export const INVITATION_TTL_MS = 72 * 60 * 60 * 1000;

/** 32 random bytes, base64url. Only its SHA-256 hash is stored. */
export function generateInviteToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashInviteToken(token) };
}

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function buildActivationLink(token: string): string {
  const base = process.env.BETTER_AUTH_URL?.trim().replace(/\/+$/, "");
  if (!base) throw new Error("BETTER_AUTH_URL no está configurado");
  return `${base}/activar?token=${encodeURIComponent(token)}`;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

const TOKEN_SHAPE = /^[A-Za-z0-9_-]{43}$/;

export type InvitationLookup =
  | { status: "valid"; invitation: { id: string; email: string; name: string; role: "admin" | "agent" | "cashier" } }
  | { status: "invalid" | "expired" | "used" | "revoked" | "user_exists" };

/** Looks up a raw token and reports whether it can still be used. */
export async function lookupInvitation(token: string | null | undefined): Promise<InvitationLookup> {
  if (!token || !TOKEN_SHAPE.test(token)) return { status: "invalid" };
  const invitation = await prisma.invitation.findUnique({
    where: { tokenHash: hashInviteToken(token) },
    select: { id: true, email: true, name: true, role: true, expiresAt: true, acceptedAt: true, revokedAt: true },
  });
  if (!invitation) return { status: "invalid" };
  if (invitation.acceptedAt) return { status: "used" };
  if (invitation.revokedAt) return { status: "revoked" };
  if (invitation.expiresAt <= new Date()) return { status: "expired" };
  const existing = await prisma.user.findFirst({
    where: { email: { equals: invitation.email, mode: "insensitive" } },
    select: { id: true },
  });
  if (existing) return { status: "user_exists" };
  return {
    status: "valid",
    invitation: {
      id: invitation.id,
      email: invitation.email,
      name: invitation.name,
      role: invitation.role as "admin" | "agent" | "cashier",
    },
  };
}
