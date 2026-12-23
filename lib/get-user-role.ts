import "server-only";
import { getActiveUser } from "./auth-guard";

// Both helpers validate the session through better-auth and treat
// disabled users (disabledAt set) as having no access.

export async function getUserRole(): Promise<"admin" | "agent" | "cashier" | null> {
  const user = await getActiveUser();
  return user?.role ?? null;
}

export async function getAuthUser(): Promise<{ id: string; role: "admin" | "agent" | "cashier" } | null> {
  const user = await getActiveUser();
  return user ? { id: user.id, role: user.role } : null;
}
