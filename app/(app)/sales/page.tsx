import { requireAdminPage } from "../_page-gates";
import { SalesView } from "./_sales-view";

export const dynamic = "force-dynamic";

export default async function SalesPage() {
  await requireAdminPage();
  return <SalesView />;
}
