import { redirect } from "next/navigation";
import { getActiveUser } from "@/lib/auth-guard";
import { listUsersAndInvitations } from "@/lib/actions/users";
import { isMailerConfigured } from "@/lib/mailer";
import { UsersView } from "./_users-view";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  // Server-side gate; every action in lib/actions/users.ts re-checks on its own.
  const user = await getActiveUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect(user.role === "cashier" ? "/caja" : "/installations");

  const { users, invitations } = await listUsersAndInvitations();
  return <UsersView users={users} invitations={invitations} mailerConfigured={isMailerConfigured()} />;
}
