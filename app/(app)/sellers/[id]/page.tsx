import { requireAdminPage } from "../../_page-gates";
import { SellerDetailView } from "./_seller-detail-view";

export const dynamic = "force-dynamic";

export default async function SellerDetailPage() {
  await requireAdminPage();
  return <SellerDetailView />;
}
