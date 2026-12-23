"use client";

import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { CajaOperacionRow, CajaFilters } from "@/lib/actions/caja";
import { updateCajaStatus, deleteCajaOperacion, marcarCajaValidado, procesarValidacionPago } from "@/lib/actions/caja";
import { EditOperacionDialog } from "@/components/caja/edit-operacion-dialog";
import { ValidarPagoDialog } from "@/components/caja/validar-pago-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, NativeSelect, EmptyState } from "@/components/app-ui";
import { amount } from "@/lib/format";
import { ArrowDownLeft, ArrowUpRight, Check, Loader2, Pencil, Search, ShieldCheck, Trash2, Vault, X } from "lucide-react";

interface OperacionesTableProps {
  rows: CajaOperacionRow[];
  filters: CajaFilters;
  isAdmin: boolean;
  canValidarPago: boolean;
  onFiltersChange: (filters: CajaFilters) => void;
  onRefresh: () => void;
}

const STATUS_TONE: Record<string, string> = {
  CARGADO: "bg-warning",
  REGISTRADO: "bg-success",
  CANCELADO: "bg-destructive",
};

const STATUS_LABELS: Record<string, string> = {
  CARGADO: "Cargado",
  REGISTRADO: "Registrado",
  CANCELADO: "Cancelado",
};

function StatusDot({ tone, children }: { tone: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px]">
      <span aria-hidden className={cn("size-1.5 rounded-full", tone)} />
      {children}
    </span>
  );
}

export function OperacionesTable({
  rows,
  filters,
  isAdmin,
  canValidarPago,
  onFiltersChange,
  onRefresh,
}: OperacionesTableProps) {
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [editRow, setEditRow] = useState<CajaOperacionRow | null>(null);
  const [manualRow, setManualRow] = useState<CajaOperacionRow | null>(null);
  const showAcciones = isAdmin || canValidarPago;

  async function handleValidarPago(row: CajaOperacionRow) {
    if (!row.cedula) {
      toast.error("Esta operación no tiene cédula registrada");
      return;
    }
    setActionLoading(row.id);
    const result = await procesarValidacionPago(row.id);
    setActionLoading(null);
    if (result.status === "validado") {
      toast.success(result.mensaje);
      onRefresh();
    } else if (result.status === "manual") {
      setManualRow(row);
    } else {
      toast.error(result.error);
    }
  }

  async function handleManualValidated() {
    if (!manualRow) return;
    await marcarCajaValidado(manualRow.id, true);
    setManualRow(null);
    onRefresh();
  }

  async function handleStatusChange(id: number, status: "REGISTRADO" | "CANCELADO") {
    setActionLoading(id);
    const result = await updateCajaStatus(id, status);
    setActionLoading(null);
    if (result.success) onRefresh();
  }

  async function handleDelete(id: number) {
    if (!window.confirm("¿Eliminar esta operación permanentemente? Esta acción no se puede deshacer.")) return;
    setActionLoading(id);
    const result = await deleteCajaOperacion(id);
    setActionLoading(null);
    if (result.success) onRefresh();
  }

  function setFilter<K extends keyof CajaFilters>(key: K, value: CajaFilters[K]) {
    onFiltersChange({ ...filters, [key]: value || undefined });
  }

  return (
    <div className="space-y-4">
      <EditOperacionDialog
        row={editRow}
        onClose={() => setEditRow(null)}
        onSuccess={onRefresh}
      />
      <ValidarPagoDialog
        open={manualRow != null}
        initialCedula={manualRow?.cedula ?? undefined}
        onClose={() => setManualRow(null)}
        onValidated={handleManualValidated}
      />
      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-x-3 gap-y-3 rounded-lg border bg-card px-3 py-3">
        <Field label="Buscar" className="w-full sm:w-56">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Descripción..."
              value={filters.search ?? ""}
              onChange={(e) => setFilter("search", e.target.value || undefined)}
              className="pl-8"
            />
          </div>
        </Field>
        <Field label="Moneda">
          <NativeSelect
            value={filters.currency ?? ""}
            onChange={(e) => setFilter("currency", (e.target.value as "USD" | "BCV") || undefined)}
          >
            <option value="">Todas</option>
            <option value="USD">USD</option>
            <option value="BCV">BCV</option>
          </NativeSelect>
        </Field>
        <Field label="Tipo">
          <NativeSelect
            value={filters.type ?? ""}
            onChange={(e) => setFilter("type", (e.target.value as "DEPOSITO" | "RETIRO") || undefined)}
          >
            <option value="">Todos</option>
            <option value="DEPOSITO">Depósito</option>
            <option value="RETIRO">Retiro</option>
          </NativeSelect>
        </Field>
        <Field label="Estado">
          <NativeSelect
            value={filters.status ?? ""}
            onChange={(e) =>
              setFilter("status", (e.target.value as "CARGADO" | "REGISTRADO" | "CANCELADO") || undefined)
            }
          >
            <option value="">Todos</option>
            <option value="CARGADO">Cargado</option>
            <option value="REGISTRADO">Registrado</option>
            <option value="CANCELADO">Cancelado</option>
          </NativeSelect>
        </Field>
        <Field label="Desde">
          <Input
            type="date"
            value={filters.startDate ?? ""}
            onChange={(e) => setFilter("startDate", e.target.value || undefined)}
            className="w-[148px]"
          />
        </Field>
        <Field label="Hasta">
          <Input
            type="date"
            value={filters.endDate ?? ""}
            onChange={(e) => setFilter("endDate", e.target.value || undefined)}
            className="w-[148px]"
          />
        </Field>
        {Object.values(filters).some(Boolean) && (
          <Button variant="ghost" onClick={() => onFiltersChange({})} className="ml-auto">
            <X /> Limpiar
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border bg-card">
        {rows.length === 0 ? (
          <EmptyState
            icon={<Vault />}
            title="No hay operaciones"
            description={Object.values(filters).some(Boolean) ? "Ninguna operación coincide con los filtros." : "Registra la primera con “Nueva operación”."}
          />
        ) : (
          <table className="w-full text-[13px] tabular-nums">
            <thead>
              <tr className="border-b bg-muted text-left text-xs text-muted-foreground">
                <th className="h-8 px-3 font-medium">Fecha</th>
                <th className="h-8 px-3 font-medium">Tipo</th>
                <th className="h-8 px-3 font-medium">Descripción</th>
                <th className="h-8 px-3 font-medium">Cédula</th>
                <th className="h-8 px-3 text-right font-medium">Monto</th>
                <th className="h-8 px-3 font-medium">Moneda</th>
                <th className="h-8 px-3 font-medium">Estado</th>
                <th className="h-8 px-3 font-medium">Validado</th>
                <th className="h-8 px-3 font-medium">Cargado por</th>
                <th className="h-8 px-3 font-medium">Registrado por</th>
                {showAcciones && <th className="sticky right-0 h-8 bg-muted pr-3 pl-2 text-right font-medium shadow-[-1px_0_0_var(--border)]"><span className="sr-only">Acciones</span></th>}
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((row) => {
                const busy = actionLoading === row.id;
                return (
                <tr
                  key={row.id}
                  className={cn(
                    "group transition-colors duration-100 hover:bg-accent/60",
                    row.status === "CANCELADO" && "text-muted-foreground [&_td]:line-through [&_td]:decoration-muted-foreground/40 [&_td:last-child]:no-underline"
                  )}
                >
                  <td className="h-10 px-3 whitespace-nowrap text-muted-foreground">
                    {new Date(row.createdAt).toLocaleDateString("es-VE")}
                  </td>
                  <td className="px-3 whitespace-nowrap">
                    <span className={cn("inline-flex items-center gap-1 text-[13px]", row.type === "DEPOSITO" ? "text-success-foreground" : "text-destructive-foreground")}>
                      {row.type === "DEPOSITO" ? <ArrowDownLeft className="size-3.5" /> : <ArrowUpRight className="size-3.5" />}
                      {row.type === "DEPOSITO" ? "Depósito" : "Retiro"}
                    </span>
                  </td>
                  <td className="max-w-xs truncate px-3" title={row.description}>{row.description}</td>
                  <td className="px-3 whitespace-nowrap font-mono text-xs text-muted-foreground">{row.cedula ?? "—"}</td>
                  <td className={cn("px-3 text-right font-medium whitespace-nowrap", row.type === "DEPOSITO" ? "text-success-foreground" : "text-destructive-foreground")}>
                    {row.type === "RETIRO" ? "−" : "+"}
                    {row.currency === "USD" ? "$" : "Bs. "}{amount(row.amount - (row.commission ?? 0))}
                    {row.commission > 0 && (
                      <span className="block text-2xs font-normal text-muted-foreground" title="Monto menos comisión / descuento">
                        {amount(row.amount)} − {amount(row.commission)} com.
                      </span>
                    )}
                  </td>
                  <td className="px-3 text-muted-foreground">{row.currency}</td>
                  <td className="px-3 whitespace-nowrap">
                    <StatusDot tone={STATUS_TONE[row.status]}>{STATUS_LABELS[row.status]}</StatusDot>
                  </td>
                  <td className="px-3 whitespace-nowrap">
                    {row.validado ? (
                      <span className="inline-flex items-center gap-1 text-success-foreground"><Check className="size-3.5" /> Validado</span>
                    ) : (
                      <span className="text-muted-foreground">Pendiente</span>
                    )}
                  </td>
                  <td className="px-3 whitespace-nowrap text-muted-foreground">{row.createdByName}</td>
                  <td className="px-3 whitespace-nowrap text-muted-foreground">{row.updatedByName ?? "—"}</td>
                  {showAcciones && (
                    <td className="sticky right-0 bg-card py-1 pr-3 pl-2 whitespace-nowrap shadow-[-1px_0_0_var(--border)] transition-colors duration-100 group-hover:bg-accent">
                      <div className="flex items-center justify-end gap-1">
                        {canValidarPago && !row.validado && row.cedula && (
                          <Button size="xs" variant="outline" onClick={() => handleValidarPago(row)} disabled={busy}>
                            {busy ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
                            Validar pago
                          </Button>
                        )}
                        {isAdmin && row.status === "CARGADO" && (
                          <Button size="xs" variant="outline" onClick={() => handleStatusChange(row.id, "REGISTRADO")} disabled={busy}>
                            {busy ? <Loader2 className="animate-spin" /> : <Check />}
                            Registrar
                          </Button>
                        )}
                        {isAdmin && row.status !== "CANCELADO" && (
                          <Button size="xs" variant="ghost" onClick={() => handleStatusChange(row.id, "CANCELADO")} disabled={busy}>
                            Cancelar
                          </Button>
                        )}
                        {isAdmin && (
                          <Button size="icon-xs" variant="ghost" onClick={() => setEditRow(row)} disabled={busy} aria-label="Editar operación" title="Editar">
                            <Pencil />
                          </Button>
                        )}
                        {isAdmin && (
                          <Button
                            size="icon-xs"
                            variant="ghost"
                            onClick={() => handleDelete(row.id)}
                            disabled={busy}
                            aria-label="Eliminar operación"
                            title="Eliminar"
                            className="hover:bg-destructive/12 hover:text-destructive-foreground"
                          >
                            <Trash2 />
                          </Button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
