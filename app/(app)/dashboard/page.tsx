import { requireAdminPage } from "../_page-gates";
import { DashboardView } from "./_dashboard-view";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await requireAdminPage();
  return <DashboardView />;
}
