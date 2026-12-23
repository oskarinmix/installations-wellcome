import { requireAdminPage } from "../_page-gates";
import { SettingsView } from "./_settings-view";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await requireAdminPage();
  return <SettingsView />;
}
