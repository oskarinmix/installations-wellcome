import { requireAdminPage } from "../_page-gates";
import { ReportsView } from "./_reports-view";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  await requireAdminPage();
  return <ReportsView />;
}
