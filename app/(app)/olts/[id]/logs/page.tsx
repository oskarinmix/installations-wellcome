import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAllSyslog } from "@/lib/vsol";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import type { SyslogEntry } from "@/lib/vsol/types";
import { requireOltAdminPage } from "../../_require-admin";

const EVENT_COLOR: Record<string, string> = {
  "ONU Register": "text-primary",
  "ONU Finish": "text-primary",
  "ONU AUTH Success": "text-primary",
  "ONU Deregister": "text-destructive",
  "User Login": "text-warning-foreground",
  "User Logout": "text-warning-foreground",
};

function OnuLink({ entry, onuMap, oltId }: { entry: SyslogEntry; onuMap: Map<string, string>; oltId: string }) {
  if (!entry.mac) return <span className="text-muted-foreground">—</span>;
  const onuId = onuMap.get(entry.mac);
  if (!onuId) return <span className="font-mono text-xs text-muted-foreground">{entry.mac}</span>;
  return (
    <Link
      href={`/olts/${oltId}/onus/${onuId}`}
      className="font-mono text-xs text-primary hover:underline underline-offset-2"
    >
      {entry.mac}
    </Link>
  );
}

export default async function LogsPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOltAdminPage();
  const { id } = await params;
  const olt = await prisma.olt.findUnique({ where: { id } });
  if (!olt) notFound();

  let entries: SyslogEntry[] = [];
  let error: string | null = null;
  try { entries = await getAllSyslog(id); }
  catch (e) {
    console.error("LogsPage getAllSyslog", e instanceof Error ? e.message : e);
    error = "No se pudieron cargar los registros";
  }

  const onus = await prisma.onu.findMany({
    where: { oltId: id },
    select: { id: true, serialNumber: true },
  });
  const onuMap = new Map(onus.map(o => [o.serialNumber, o.id]));

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Registros del sistema</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          {error ? "Error al cargar registros" : `${entries.length} entradas`}
        </p>
      </div>

      {error ? (
        <div className="flex items-center gap-2 text-sm text-destructive">
          <AlertTriangle className="size-4 shrink-0" />
          {error}
        </div>
      ) : (
        <div className="rounded-lg border border-border overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-muted">
                <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Hora</th>
                <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Nivel</th>
                <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Evento</th>
                <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">ONU</th>
                <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">PON</th>
                <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Motivo / detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {entries.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Sin registros.</td>
                </tr>
              )}
              {entries.map((e, i) => (
                <tr key={i} className="hover:bg-accent/60 transition-colors">
                  <td className="px-3 py-2 font-mono whitespace-nowrap text-muted-foreground">
                    {e.timestamp.toLocaleString("es-CO", { dateStyle: "short", timeStyle: "medium" })}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">{e.level}</td>
                  <td className={`px-3 py-2 font-medium ${EVENT_COLOR[e.event] ?? "text-foreground"}`}>{e.event}</td>
                  <td className="px-3 py-2"><OnuLink entry={e} onuMap={onuMap} oltId={id} /></td>
                  <td className="px-3 py-2 font-mono text-muted-foreground">
                    {e.ponPort ? `${e.ponPort}:${e.onuIndex}` : "—"}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground max-w-xs truncate" title={e.deregReason ?? e.message}>
                    {e.deregReason ?? (e.mac ? "—" : e.message)}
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
