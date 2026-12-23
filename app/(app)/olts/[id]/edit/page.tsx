import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { EditOltForm } from "../../_edit-form";
import { requireOltAdminPage } from "../../_require-admin";

export default async function EditOltPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOltAdminPage();
  const { id } = await params;
  const olt = await prisma.olt.findUnique({ where: { id } });
  if (!olt) notFound();

  return (
    <div className="max-w-md space-y-4">
      <div>
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Editar OLT</h2>
        <p className="text-xs text-muted-foreground mt-0.5">Ajustes de conexión de {olt.name}.</p>
      </div>
      <div className="rounded-lg border bg-card p-4">
        <EditOltForm
          id={olt.id}
          initial={{ name: olt.name, host: olt.host, port: olt.port, username: olt.username }}
        />
      </div>
    </div>
  );
}
