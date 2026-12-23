import { requireAdminPage } from "../_page-gates";
import { SellersView } from "./_sellers-view";

export const dynamic = "force-dynamic";

export default async function SellersPage() {
  await requireAdminPage();
  return <SellersView />;
}
