import Link from "next/link";
import { OltForm } from "../_form";
import { ArrowLeft } from "lucide-react";
import { requireOltAdminPage } from "../_require-admin";

export default async function NewOltPage() {
  await requireOltAdminPage();
  return (
    <div className="max-w-md space-y-5">
      <div>
        <Link
          href="/olts"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors mb-3"
        >
          <ArrowLeft className="size-3" />
          OLTs
        </Link>
        <h1 className="text-lg leading-tight font-semibold tracking-[-0.015em]">Agregar OLT</h1>
        <p className="text-xs text-muted-foreground mt-0.5">Configura la conexión SSH con la OLT de fibra.</p>
      </div>
      <div className="rounded-lg border bg-card p-4">
        <OltForm />
      </div>
    </div>
  );
}
