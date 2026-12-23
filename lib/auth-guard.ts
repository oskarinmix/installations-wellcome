// Server-only auth guards. Import from server actions, route handlers or server components.
import "server-only";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type AppRole = "admin" | "agent" | "cashier";

export type AuthedUser = {
  id: string;
  name: string;
  email: string;
  role: AppRole;
};

export class AuthError extends Error {
  constructor(message = "No autorizado") {
    super(message);
    this.name = "AuthError";
  }
}

/**
 * Returns the signed-in, active user or null. The session is validated by better-auth;
 * role and disabledAt are read from the database so changes apply immediately.
 */
export async function getActiveUser(): Promise<AuthedUser | null> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return null;
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, name: true, email: true, role: true, disabledAt: true },
    });
    if (!user || user.disabledAt) return null;
    return { id: user.id, name: user.name, email: user.email, role: user.role as AppRole };
  } catch {
    return null;
  }
}

/** Throws unless there is a signed-in user whose account is not disabled. */
export async function requireUser(): Promise<AuthedUser> {
  const user = await getActiveUser();
  if (!user) throw new AuthError("No autorizado");
  return user;
}

/** Throws unless the signed-in, active user has one of the given roles. */
export async function requireRole(...roles: AppRole[]): Promise<AuthedUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) throw new AuthError("No autorizado");
  return user;
}

export function requireAdmin(): Promise<AuthedUser> {
  return requireRole("admin");
}
