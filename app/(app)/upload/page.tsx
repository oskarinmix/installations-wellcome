import { requireAdminPage } from "../_page-gates";
import { UploadView } from "./_upload-view";

export const dynamic = "force-dynamic";

export default async function UploadPage() {
  await requireAdminPage();
  return <UploadView />;
}
