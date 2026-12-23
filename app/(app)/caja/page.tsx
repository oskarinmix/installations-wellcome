import { requireCajaPage } from "../_page-gates";
import { CajaView } from "./_caja-view";

export const dynamic = "force-dynamic";

export default async function CajaPage() {
  await requireCajaPage();
  return <CajaView />;
}
