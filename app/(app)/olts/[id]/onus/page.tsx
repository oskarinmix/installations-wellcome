import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { RefreshButton } from "./_refresh-button";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { StrandDot } from "@/components/strand";
import { ponStrand } from "@/lib/fiber";
import { requireOltAdminPage } from "../../_require-admin";

function StatusDot({ status }: { status: string }) {
  const online = status === "online";
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`inline-block size-1.5 rounded-full ${online ? "bg-success" : "bg-destructive"}`} />
      <span className={`text-xs font-medium ${online ? "text-success-foreground" : "text-destructive-foreground"}`}>{online ? "en línea" : status === "offline" ? "fuera de línea" : status}</span>
    </span>
  );
}

function Dbm({ val }: { val: number | null }) {
  if (val == null) return <span className="text-muted-foreground">—</span>;
  const color = val < -25 ? "text-destructive-foreground" : val < -22 ? "text-warning-foreground" : "text-success-foreground";
  return <span className={`font-mono text-xs ${color}`}>{val.toFixed(1)}</span>;
}

function Num({ val, unit }: { val: number | null; unit: string }) {
  if (val == null) return <span className="text-muted-foreground">—</span>;
  return <span className="font-mono text-xs">{val.toFixed(1)} {unit}</span>;
}

export default async function OnusPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  await requireOltAdminPage();
  const [{ id }, { q }] = await Promise.all([params, searchParams]);
  const olt = await prisma.olt.findUnique({ where: { id } });
  if (!olt) notFound();

  const [onus, refresh] = await Promise.all([
    prisma.onu.findMany({
      where: {
        oltId: id,
        ...(q ? {
          OR: [
            { serialNumber: { contains: q } },
            { name: { contains: q } },
          ],
        } : {}),
      },
      orderBy: [{ ponPort: "asc" }, { onuIndex: "asc" }],
    }),
    prisma.listRefresh.findUnique({ where: { oltId: id } }),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[15px] font-semibold tracking-[-0.01em]">ONUs</h2>
          <p className="text-xs text-muted-foreground mt-0.5">{onus.length} equipos</p>
        </div>
        <div className="flex items-center gap-3">
          {refresh && (
            <span className="text-xs text-muted-foreground hidden sm:block">
              Actualizado {refresh.refreshedAt.toLocaleString("es-VE")}
            </span>
          )}
          <RefreshButton oltId={id} />
        </div>
      </div>

      <form action={`/olts/${id}/onus`} className="relative max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
        <Input
          name="q"
          placeholder="Buscar por serial o nombre..."
          defaultValue={q ?? ""}
          className="pl-8"
        />
      </form>

      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-[13px] tabular-nums">
          <thead>
            <tr className="border-b border-border bg-muted">
              <th className="px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">PON</th>
              <th className="px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">Nombre</th>
              <th className="px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">Estado</th>
              <th className="px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">Dist.</th>
              <th className="px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">RX (dBm)</th>
              <th className="px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">TX (dBm)</th>
              <th className="px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">Bias (mA)</th>
              <th className="px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">Temp (°C)</th>
              <th className="px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">V</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {onus.length === 0 && (
              <tr>
                <td colSpan={10} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  {q ? `Ninguna ONU coincide con "${q}"` : "No hay ONUs. Pulsa Actualizar."}
                </td>
              </tr>
            )}
            {onus.map((o) => (
              <tr key={o.id} className="hover:bg-accent/60 transition-colors duration-100">
                <td className="px-3 py-2.5 font-mono text-xs whitespace-nowrap"><span className="inline-flex items-center gap-2"><StrandDot strand={ponStrand(o.ponPort)} />{o.ponPort}:{o.onuIndex}</span></td>
                <td className="px-3 py-2.5 text-xs max-w-[180px] truncate" title={o.name ?? undefined}>
                  {o.name ?? <span className="text-muted-foreground font-mono">{o.serialNumber}</span>}
                </td>
                <td className="px-3 py-2.5"><StatusDot status={o.status} /></td>
                <td className="px-3 py-2.5 font-mono text-xs">{o.distance != null ? `${o.distance}m` : "—"}</td>
                <td className="px-3 py-2.5"><Dbm val={o.rxPowerDbm} /></td>
                <td className="px-3 py-2.5"><Dbm val={o.txPowerDbm} /></td>
                <td className="px-3 py-2.5"><Num val={o.txBiasCurrentMa} unit="mA" /></td>
                <td className="px-3 py-2.5"><Num val={o.temperatureC} unit="°C" /></td>
                <td className="px-3 py-2.5"><Num val={o.voltageV} unit="V" /></td>
                <td className="px-3 py-2.5 text-right">
                  <Link
                    href={`/olts/${id}/onus/${o.id}`}
                    className="text-xs font-medium text-foreground underline decoration-border-strong underline-offset-4 transition-colors hover:decoration-foreground"
                  >
                    Detalles
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
