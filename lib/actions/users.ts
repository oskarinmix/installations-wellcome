"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-guard";
import { sendInviteEmail } from "@/lib/mailer";
import {
  INVITATION_TTL_MS,
  buildActivationLink,
  generateInviteToken,
  normalizeEmail,
} from "@/lib/invitations";

// Every exported function here is a public endpoint: each one checks on the server
// that the caller is an active admin before doing anything.

type Role = "admin" | "agent" | "cashier";
const roleSchema = z.enum(["admin", "agent", "cashier"]);

export type UserListItem = {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
  disabledAt: Date | null;
  isSelf: boolean;
};

export type InvitationListItem = {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
  expiresAt: Date;
  expired: boolean;
  invitedByName: string | null;
};

export type InviteResult =
  | { ok: true; emailSent: true }
  | { ok: true; emailSent: false; link: string; reason: "not_configured" | "failed" }
  | { ok: false; error: string };

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function listUsersAndInvitations(): Promise<{
  users: UserListItem[];
  invitations: InvitationListItem[];
}> {
  const admin = await requireAdmin();
  const [users, invitations] = await Promise.all([
    prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, createdAt: true, disabledAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.invitation.findMany({
      where: { acceptedAt: null, revokedAt: null },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        expiresAt: true,
        invitedBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const now = new Date();
  return {
    users: users.map((u) => ({ ...u, role: u.role as Role, isSelf: u.id === admin.id })),
    invitations: invitations.map((i) => ({
      id: i.id,
      name: i.name,
      email: i.email,
      role: i.role as Role,
      createdAt: i.createdAt,
      expiresAt: i.expiresAt,
      expired: i.expiresAt <= now,
      invitedByName: i.invitedBy?.name ?? null,
    })),
  };
}

const inviteSchema = z.object({
  name: z.string().trim().min(1, "Ingresa el nombre").max(120, "Nombre demasiado largo"),
  email: z.string().trim().toLowerCase().pipe(z.email("Correo no válido")).pipe(z.string().max(254)),
  role: roleSchema,
});

async function issueInvitation(data: { name: string; email: string; role: Role }, invitedById: string): Promise<InviteResult> {
  const { token, tokenHash } = generateInviteToken();
  let link: string;
  try {
    link = buildActivationLink(token);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "No se pudo generar el enlace" };
  }

  await prisma.$transaction([
    // Only one live invitation per email: revoke any earlier pending ones.
    prisma.invitation.updateMany({
      where: { email: data.email, acceptedAt: null, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
    prisma.invitation.create({
      data: {
        email: data.email,
        name: data.name,
        role: data.role,
        tokenHash,
        expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
        invitedById,
      },
    }),
  ]);

  const mail = await sendInviteEmail({ to: data.email, name: data.name, link });
  if (mail.sent) return { ok: true, emailSent: true };
  return { ok: true, emailSent: false, link: mail.link, reason: mail.reason };
}

async function emailHasUser(email: string): Promise<boolean> {
  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true },
  });
  return !!user;
}

export async function inviteUser(input: { name: string; email: string; role: Role }): Promise<InviteResult> {
  const admin = await requireAdmin();
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  const data = { ...parsed.data, email: normalizeEmail(parsed.data.email) };
  if (await emailHasUser(data.email)) return { ok: false, error: "Ya existe un usuario con ese correo" };
  return issueInvitation(data, admin.id);
}

export async function resendInvitation(invitationId: string): Promise<InviteResult> {
  const admin = await requireAdmin();
  const id = z.string().min(1).max(64).safeParse(invitationId);
  if (!id.success) return { ok: false, error: "Invitación no válida" };
  const invitation = await prisma.invitation.findUnique({
    where: { id: id.data },
    select: { email: true, name: true, role: true, acceptedAt: true, revokedAt: true },
  });
  if (!invitation || invitation.acceptedAt || invitation.revokedAt) {
    return { ok: false, error: "La invitación ya no está pendiente" };
  }
  if (await emailHasUser(invitation.email)) return { ok: false, error: "Ya existe un usuario con ese correo" };
  // issueInvitation revokes the old token and creates a new one.
  return issueInvitation(
    { email: invitation.email, name: invitation.name, role: invitation.role as Role },
    admin.id,
  );
}

export async function revokeInvitation(invitationId: string): Promise<ActionResult> {
  await requireAdmin();
  const id = z.string().min(1).max(64).safeParse(invitationId);
  if (!id.success) return { ok: false, error: "Invitación no válida" };
  const res = await prisma.invitation.updateMany({
    where: { id: id.data, acceptedAt: null, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (res.count === 0) return { ok: false, error: "La invitación ya no está pendiente" };
  return { ok: true };
}

export async function updateUserRole(userId: string, role: Role): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsedRole = roleSchema.safeParse(role);
  const parsedId = z.string().min(1).max(64).safeParse(userId);
  if (!parsedRole.success || !parsedId.success) return { ok: false, error: "Datos no válidos" };
  if (parsedId.data === admin.id) return { ok: false, error: "No puedes cambiar tu propio rol" };
  const res = await prisma.user.updateMany({ where: { id: parsedId.data }, data: { role: parsedRole.data } });
  if (res.count === 0) return { ok: false, error: "Usuario no encontrado" };
  return { ok: true };
}

export async function setUserDisabled(userId: string, disabled: boolean): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsedId = z.string().min(1).max(64).safeParse(userId);
  if (!parsedId.success || typeof disabled !== "boolean") return { ok: false, error: "Datos no válidos" };
  if (parsedId.data === admin.id) return { ok: false, error: "No puedes desactivar tu propia cuenta" };
  const exists = await prisma.user.findUnique({ where: { id: parsedId.data }, select: { id: true } });
  if (!exists) return { ok: false, error: "Usuario no encontrado" };
  if (disabled) {
    await prisma.$transaction([
      prisma.user.update({ where: { id: parsedId.data }, data: { disabledAt: new Date() } }),
      prisma.session.deleteMany({ where: { userId: parsedId.data } }),
    ]);
  } else {
    await prisma.user.update({ where: { id: parsedId.data }, data: { disabledAt: null } });
  }
  return { ok: true };
}

/**
 * Permanently deletes a user, their sessions, linked accounts and the invitations they sent.
 * Users who created caja operations can't be deleted (the records keep their author);
 * deactivate them instead.
 */
export async function deleteUser(userId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsedId = z.string().min(1).max(64).safeParse(userId);
  if (!parsedId.success) return { ok: false, error: "Datos no válidos" };
  if (parsedId.data === admin.id) return { ok: false, error: "No puedes eliminar tu propia cuenta" };

  const user = await prisma.user.findUnique({
    where: { id: parsedId.data },
    select: { id: true, _count: { select: { cajaCreated: true } } },
  });
  if (!user) return { ok: false, error: "Usuario no encontrado" };
  if (user._count.cajaCreated > 0) {
    return {
      ok: false,
      error: `Tiene ${user._count.cajaCreated} operaciones de caja registradas. Desactívalo en lugar de eliminarlo.`,
    };
  }

  try {
    // Sessions and accounts cascade; caja updatedBy references are set to null.
    await prisma.user.delete({ where: { id: user.id } });
  } catch (e) {
    console.error("deleteUser", e instanceof Error ? e.message : e);
    return { ok: false, error: "No se pudo eliminar el usuario" };
  }
  return { ok: true };
}
