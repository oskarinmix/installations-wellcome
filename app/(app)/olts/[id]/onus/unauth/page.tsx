import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { listUnauthOnus } from "@/lib/vsol";
import { AuthorizeRow } from "./_authorize-row";
import { Card } from "@/components/ui/card";
import { AlertTriangle, ShieldAlert } from "lucide-react";
import { requireOltAdminPage } from "../../../_require-admin";

export default async function UnauthPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOltAdminPage();
  const { id } = await params;
  const olt = await prisma.olt.findUnique({ where: { id } });
  if (!olt) notFound();

  let rows: Awaited<ReturnType<typeof listUnauthOnus>> = [];
  let error: string | null = null;
  try { rows = await listUnauthOnus(id); }
  catch (e) {
    console.error("UnauthPage listUnauthOnus", e instanceof Error ? e.message : e);
    error = "No se pudieron consultar las ONUs no autorizadas";
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">ONUs no autorizadas</h2>
        <p className="text-xs text-muted-foreground mt-0.5">Equipos esperando autorización</p>
      </div>

      {error && (
        <Card className="flex-row items-start gap-3 border-destructive/25 bg-destructive/10 p-4">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive-foreground" />
          <p className="text-[13px] text-destructive-foreground">{error}</p>
        </Card>
      )}

      {rows.length === 0 && !error && (
        <div className="flex flex-col items-center gap-2 py-12 text-center">
          <ShieldAlert className="size-8 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">No se descubrieron ONUs sin autorizar.</p>
        </div>
      )}

      {rows.length > 0 && (
        <div className="rounded-lg border border-border overflow-hidden">
          <table className="w-full text-[13px] tabular-nums">
            <thead>
              <tr className="border-b border-border bg-muted">
                <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">PON</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">Serial</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">Modelo</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={`${r.ponPort}-${r.serialNumber}`} className="hover:bg-accent/60 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs">{r.ponPort}</td>
                  <td className="px-4 py-3 font-mono text-xs tracking-wide">{r.serialNumber}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{r.model ?? "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <AuthorizeRow oltId={id} ponPort={r.ponPort} serialNumber={r.serialNumber} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
