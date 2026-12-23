import { redirect } from "next/navigation";
import { getActiveUser, type AuthedUser } from "@/lib/auth-guard";

/** Signed-in, active user or a redirect to /login. */
export async function requirePageUser(): Promise<AuthedUser> {
  const user = await getActiveUser();
  if (!user) redirect("/login");
  return user;
}

/** Admin-only pages. Cashiers go to /caja; agents go to /installations. */
export async function requireAdminPage(): Promise<AuthedUser> {
  const user = await requirePageUser();
  if (user.role !== "admin") {
    redirect(user.role === "cashier" ? "/caja" : "/installations");
  }
  return user;
}

/** /caja is limited to admin and cashier. */
export async function requireCajaPage(): Promise<AuthedUser> {
  const user = await requirePageUser();
  if (user.role !== "admin" && user.role !== "cashier") {
    redirect("/installations");
  }
  return user;
}
