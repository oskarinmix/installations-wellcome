import { requireAdminPage } from "../_page-gates";
import { InstallersView } from "./_installers-view";

export const dynamic = "force-dynamic";

export default async function InstallersPage() {
  await requireAdminPage();
  return <InstallersView />;
}
