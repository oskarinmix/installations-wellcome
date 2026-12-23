import { redirect } from "next/navigation";
import { getActiveUser } from "@/lib/auth-guard";

/** Server-only gate for OLT pages. Data must not render without an admin session. */
export async function requireOltAdminPage(): Promise<void> {
  const user = await getActiveUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/installations");
}
