import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSystemInfo } from "@/lib/vsol";
import { StatGrid, Stat, Panel, InlineBar } from "@/components/app-ui";
import { StrandDot } from "@/components/strand";
import { ponStrand } from "@/lib/fiber";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { requireOltAdminPage } from "../_require-admin";

export default async function OltDashboardPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOltAdminPage();
  const { id } = await params;
  const olt = await prisma.olt.findUnique({ where: { id } });
  if (!olt) notFound();

  const [onuStats, refresh, ponRows] = await Promise.all([
    prisma.onu.groupBy({
      by: ["status"],
      where: { oltId: id },
      _count: { status: true },
    }),
    prisma.listRefresh.findUnique({ where: { oltId: id } }),
    prisma.onu.groupBy({
      by: ["ponPort"],
      where: { oltId: id },
      _count: { id: true },
      orderBy: { ponPort: "asc" },
    }),
  ]);

  const total = onuStats.reduce((s, r) => s + r._count.status, 0);
  const online = onuStats.find(r => r.status === "online")?._count.status ?? 0;
  const offline = total - online;
  const portMax = ponRows.reduce((m, r) => Math.max(m, r._count.id), 0);

  let sysInfo: Awaited<ReturnType<typeof getSystemInfo>> | null = null;
  let sysError: string | null = null;
  try { sysInfo = await getSystemInfo(id); }
  catch (e) {
    console.error("OltDashboardPage getSystemInfo", e instanceof Error ? e.message : e);
    sysError = "No se pudo leer la información del sistema";
  }

  return (
    <div className="space-y-5">
      {sysError && (
        <div role="alert" className="flex items-start gap-3 rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-3">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive-foreground" />
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-destructive-foreground">No se pudo leer la información del sistema</p>
            <p className="mt-0.5 font-mono text-xs break-all text-muted-foreground">{sysError}</p>
          </div>
        </div>
      )}

      <StatGrid className="md:grid-cols-3">
        <Stat label="ONUs totales" value={total} />
        <Stat
          label={<><span aria-hidden className="size-1.5 rounded-full bg-success" /> En línea</>}
          value={online}
          sub={total > 0 ? `${((online / total) * 100).toFixed(0)}% del total` : undefined}
        />
        <Stat
          label={<><span aria-hidden className="size-1.5 rounded-full bg-destructive" /> Fuera de línea</>}
          value={offline}
          tone={offline > 0 ? "negative" : "default"}
          className="col-span-2 md:col-span-1"
        />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-3">
        {ponRows.length > 0 && (
          <Panel
            title="ONUs por puerto PON"
            description="Cada puerto lleva el color de su hilo de fibra."
            className="lg:col-span-2"
            bodyClassName="p-0"
          >
            <ul className="divide-y">
              {ponRows.map((r, i) => {
                const strand = ponStrand(r.ponPort, i);
                return (
                  <li key={r.ponPort}>
                    <Link
                      href={`/olts/${id}/onus`}
                      className="grid grid-cols-[6rem_1fr_3rem] items-center gap-4 px-4 py-2 text-[13px] transition-colors hover:bg-accent/60"
                    >
                      <span className="inline-flex items-center gap-2 font-mono text-xs">
                        <StrandDot strand={strand} />
                        {r.ponPort}
                      </span>
                      <InlineBar value={r._count.id} max={portMax} strand={strand} />
                      <span className="text-right font-medium tabular-nums">{r._count.id}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Panel>
        )}

        {sysInfo && (
          <Panel title="Equipo" bodyClassName="p-0">
            <dl className="divide-y text-[13px]">
              {[
                ["Modelo", sysInfo.model],
                ["Versión SW", sysInfo.swVersion],
                ["Versión HW", sysInfo.hwVersion],
                ["Serial", sysInfo.serial],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-4 px-4 py-2.5">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="truncate font-mono text-xs">{v ?? "—"}</dd>
                </div>
              ))}
            </dl>
          </Panel>
        )}
      </div>

      {refresh && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <RefreshCw className="size-3" />
          Última sincronización de ONUs: {refresh.refreshedAt.toLocaleString("es-VE")} · {refresh.onuCount} ONUs
        </p>
      )}

      {total === 0 && (
        <p className="text-[13px] text-muted-foreground">
          No hay ONUs en la base de datos.{" "}
          <Link href={`/olts/${id}/onus`} className="font-medium text-foreground underline decoration-border-strong hover:decoration-foreground">
            Ve a ONUs y pulsa Actualizar
          </Link>
        </p>
      )}
    </div>
  );
}
