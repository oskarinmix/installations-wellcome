"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multi-select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  getAllInstallations,
  getGlobalFilterOptions,
  getSellersList,
  getAllAvailableWeeks,
  getPlanPrices,
  getZones,
  createInstallation,
  updateInstallation,
  deleteInstallation,
  getCurrentUserRole,
  generateWeeklySummary,
} from "@/lib/actions";
import { getAvailableWeeks, getLastCompleteWeek, type WeekRange } from "@/lib/week-utils";
import { Combobox } from "@/components/ui/combobox";
import { Search, Wrench, X, Plus, Pencil, Trash2, Download, FileSpreadsheet, FileText, ChevronDown, Loader2, ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";
import { PageHeader, StatGrid, Stat, Field, NativeSelect, Skeleton, EmptyState } from "@/components/app-ui";
import { StrandDot, StrandLabel } from "@/components/strand";
import { money, amount, count } from "@/lib/format";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Link from "next/link";
import { PAYMENT_METHODS, currencyFromPaymentMethod } from "@/lib/payment-methods";
import { toast } from "sonner";

type Installation = Awaited<ReturnType<typeof getAllInstallations>>[number];
type SortKey = "transactionDate" | "customerName" | "sellerName" | "zone" | "plan" | "subscriptionAmount" | "installationType" | "currency" | "paymentMethod";
type SortDir = "asc" | "desc";

const emptyFilters = {
  search: "",
  startDate: "",
  endDate: "",
  seller: "",
  zones: [] as string[],
  currency: "",
  installationType: "",
};

const today = new Date().toISOString().slice(0, 10);

const emptyForm = {
  transactionDate: today,
  customerName: "",
  sellerId: "",
  zone: "",
  customZone: "",
  planId: "",
  installationType: "PAID" as "FREE" | "PAID",
  paymentMethod: "",
  referenceCode: "",
  installationFee: "",
};

type Seller = { id: number; sellerName: string };
type Plan = { id: number; name: string; price: number };

export default function InstallationsPage() {
  const [data, setData] = useState<Installation[]>([]);
  const [filterOptions, setFilterOptions] = useState<{ sellers: string[]; zones: string[] }>({ sellers: [], zones: [] });
  const [filters, setFilters] = useState(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>("transactionDate");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  // Week filter
  const [weeks, setWeeks] = useState<WeekRange[]>([]);
  const [selectedWeek, setSelectedWeek] = useState<string>(""); // ISO string of week start, "" = all

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [zoneOptions, setZoneOptions] = useState<string[]>([]);
  const [dialogLoading, setDialogLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Installation | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [role, setRole] = useState<"admin" | "agent" | "cashier" | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Custom range summary
  const [customSummaryLoading, setCustomSummaryLoading] = useState(false);

  useEffect(() => {
    getCurrentUserRole().then((res) => setRole(res?.role ?? null));
    getGlobalFilterOptions().then(setFilterOptions);
    getAllAvailableWeeks().then((dates) => {
      const available = getAvailableWeeks(dates.map((d) => new Date(d)));
      setWeeks(available);
    });
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);

    // If a week is selected, use its date range instead of manual dates
    let startDate = filters.startDate || undefined;
    let endDate = filters.endDate || undefined;
    if (selectedWeek) {
      const week = weeks.find((w) => w.start.toISOString() === selectedWeek);
      if (week) {
        startDate = week.start.toISOString();
        endDate = week.end.toISOString();
      }
    }

    const res = await getAllInstallations({
      search: filters.search || undefined,
      startDate,
      endDate,
      seller: filters.seller || undefined,
      zones: filters.zones.length > 0 ? filters.zones : undefined,
      currency: (filters.currency || undefined) as "USD" | "BCV" | undefined,
      installationType: (filters.installationType || undefined) as "FREE" | "PAID" | undefined,
    });
    setData(res);
    setLoading(false);
  }, [filters, selectedWeek, weeks]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const sorted = useMemo(() => {
    const copy = [...data];
    copy.sort((a, b) => {
      let aVal: string | number | Date = a[sortKey];
      let bVal: string | number | Date = b[sortKey];

      if (sortKey === "transactionDate") {
        aVal = new Date(aVal as Date).getTime();
        bVal = new Date(bVal as Date).getTime();
      }

      if (typeof aVal === "string" && typeof bVal === "string") {
        const cmp = aVal.localeCompare(bVal, undefined, { sensitivity: "base" });
        return sortDir === "asc" ? cmp : -cmp;
      }

      if (aVal < bVal) return sortDir === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return copy;
  }, [data, sortKey, sortDir]);

  const summary = useMemo(() => {
    let total = 0, free = 0, paid = 0;
    let revenueUSD = 0, revenueBCV = 0;
    let commUSD = 0, commBCV = 0;
    let instCommUSD = 0, instCommBCV = 0;
    for (const row of data) {
      total++;
      if (row.installationType === "FREE") free++; else paid++;
      const amount = row.expectedPrice ?? row.subscriptionAmount;
      if (row.currency === "USD") {
        revenueUSD += amount;
        commUSD += row.sellerCommission;
        instCommUSD += row.installerCommission;
      } else {
        revenueBCV += amount;
        commBCV += row.sellerCommission;
        instCommBCV += row.installerCommission;
      }
    }
    return { total, free, paid, revenueUSD, revenueBCV, commUSD, commBCV, instCommUSD, instCommBCV };
  }, [data]);

  const onChange = (key: string, value: string | string[]) => setFilters((f) => ({ ...f, [key]: value }));

  // Dialog helpers
  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const selectedPlan = plans.find((p) => p.id === Number(form.planId));

  const ensureDialogData = async () => {
    {
      setDialogLoading(true);
      const [s, p, z] = await Promise.all([getSellersList(), getPlanPrices(), getZones()]);
      setSellers(s.map((sel) => ({ id: sel.id, sellerName: sel.name })));
      setPlans(p);
      setZoneOptions(z);
      setDialogLoading(false);
    }
  };

  const handleOpenDialog = async () => {
    setEditingId(null);
    setDialogOpen(true);
    setForm({ ...emptyForm, transactionDate: new Date().toISOString().slice(0, 10) });
    await ensureDialogData();
  };

  const handleOpenEdit = async (row: Installation) => {
    setEditingId(row.id);
    setDialogOpen(true);
    setForm({
      transactionDate: new Date(row.transactionDate).toISOString().slice(0, 10),
      customerName: row.customerName,
      sellerId: String(row.sellerId),
      zone: row.zone,
      customZone: "",
      planId: String(row.planId),
      installationType: row.installationType as "FREE" | "PAID",
      paymentMethod: row.paymentMethod,
      referenceCode: row.referenceCode || "",
      installationFee: row.installationFee != null ? String(row.installationFee) : "",
    });
    await ensureDialogData();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteInstallation(deleteTarget.id);
      setDeleteTarget(null);
      toast.success("Instalación eliminada correctamente");
      loadData();
      getGlobalFilterOptions().then(setFilterOptions);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar la instalación");
    } finally {
      setDeleting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    if (!form.paymentMethod) {
      toast.error("Debe seleccionar un método de pago.");
      setSubmitting(false);
      return;
    }

    try {
      const zone = form.zone === "__custom" ? form.customZone.trim() : form.zone;
      const payload = {
        transactionDate: form.transactionDate,
        customerName: form.customerName.trim(),
        sellerId: Number(form.sellerId),
        zone,
        planId: Number(form.planId),
        installationType: form.installationType,
        currency: currencyFromPaymentMethod(form.paymentMethod),
        subscriptionAmount: selectedPlan?.price ?? 0,
        paymentMethod: form.paymentMethod,
        referenceCode: form.referenceCode.trim() || undefined,
        installationFee: form.installationType === "PAID" && form.installationFee ? Number(form.installationFee) : undefined,
      };

      if (editingId) {
        await updateInstallation(editingId, payload);
      } else {
        await createInstallation(payload);
      }

      setDialogOpen(false);
      setEditingId(null);
      setForm({ ...emptyForm, transactionDate: new Date().toISOString().slice(0, 10) });
      toast.success(editingId ? "Instalación actualizada correctamente" : "Instalación creada correctamente");
      loadData();
      getGlobalFilterOptions().then(setFilterOptions);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : editingId ? "Error al actualizar la instalación" : "Error al crear la instalación");
    } finally {
      setSubmitting(false);
    }
  };

  const getExportData = () => {
    const headers = ["Fecha", "Cliente", "Vendedor", "Zona", "Plan", "Tipo", "Método Pago", "Moneda", "Monto", "Cobro Inst.", "Com. Vendedor", "Com. Instalador", "Referencia"];
    const rows = sorted.map((row) => [
      new Date(row.transactionDate).toLocaleDateString("es", { year: "numeric", month: "2-digit", day: "2-digit" }),
      row.customerName,
      row.sellerName,
      row.zone,
      row.plan,
      row.installationType,
      row.paymentMethod || "",
      row.currency,
      Number((row.expectedPrice ?? row.subscriptionAmount).toFixed(2)),
      row.installationFee != null ? Number(row.installationFee.toFixed(2)) : "",
      Number(row.sellerCommission.toFixed(2)),
      Number(row.installerCommission.toFixed(2)),
      row.referenceCode || "",
    ]);
    return { headers, rows };
  };

  const handleExportExcel = async () => {
    if (sorted.length === 0) return;
    const ExcelJS = (await import("exceljs")).default;
    const { headers, rows } = getExportData();
    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet("Instalaciones");
    ws.addRow(headers);
    rows.forEach((r) => ws.addRow(r));
    ws.columns = headers.map((h, i) => {
      const max = Math.max(h.length, ...rows.map((r) => String(r[i]).length));
      return { width: Math.min(max + 2, 30) };
    });
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `instalaciones_${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = async () => {
    if (sorted.length === 0) return;
    const { default: jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;
    const { headers, rows } = getExportData();
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    doc.setFontSize(14);
    doc.text("Instalaciones", 14, 15);
    doc.setFontSize(8);
    doc.text(`Exportado: ${new Date().toLocaleDateString("es")} — ${sorted.length} registros`, 14, 21);
    autoTable(doc, {
      head: [headers],
      body: rows.map((r) => r.map(String)),
      startY: 25,
      styles: { fontSize: 7, cellPadding: 1.5 },
      headStyles: { fillColor: [37, 99, 235], fontSize: 7 },
    });
    doc.save(`instalaciones_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const handleDownloadCustomSummary = async () => {
    const { startDate, endDate } = filters;
    if (!startDate || !endDate) return;
    setCustomSummaryLoading(true);
    try {
      const fmt = (d: string) => {
        const [y, m, day] = d.split("-");
        return `${day}/${m}/${y}`;
      };
      const label = `${fmt(startDate)} – ${fmt(endDate)}`;
      const base64 = await generateWeeklySummary(startDate, endDate, label);
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Resumen_${startDate}_${endDate}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Resumen descargado correctamente");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al generar resumen");
    } finally {
      setCustomSummaryLoading(false);
    }
  };

  const handleDownloadSummary = async () => {
    if (!selectedWeek) return;
    const week = weeks.find((w) => w.start.toISOString() === selectedWeek);
    if (!week) return;
    setSummaryLoading(true);
    try {
      const base64 = await generateWeeklySummary(
        week.start.toISOString(),
        week.end.toISOString(),
        week.label
      );
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Resumen_Semanal_${week.label.replace(/\s/g, "_")}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Resumen semanal descargado correctamente");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al generar resumen");
    } finally {
      setSummaryLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Instalaciones"
        description={loading ? "Cargando registros..." : `${count(sorted.length)} registro${sorted.length !== 1 ? "s" : ""} con los filtros actuales`}
        actions={
          <>
            {role === "admin" && (
              <>
                <Button variant="outline" onClick={handleDownloadSummary} disabled={!selectedWeek || summaryLoading}>
                  {summaryLoading ? <Loader2 className="animate-spin" /> : <FileText />}
                  {summaryLoading ? "Generando..." : "Resumen semanal"}
                </Button>
                {filters.startDate && filters.endDate && (
                  <Button variant="outline" onClick={handleDownloadCustomSummary} disabled={customSummaryLoading}>
                    {customSummaryLoading ? <Loader2 className="animate-spin" /> : <FileText />}
                    {customSummaryLoading ? "Generando..." : "Resumen personalizado"}
                  </Button>
                )}
              </>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" disabled={sorted.length === 0}>
                  <Download /> Exportar <ChevronDown className="size-3 opacity-60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleExportExcel} className="gap-2">
                  <FileSpreadsheet className="size-4" /> Excel (.xlsx)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleExportPdf} className="gap-2">
                  <FileText className="size-4" /> PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button onClick={handleOpenDialog}>
              <Plus /> Nueva instalación
            </Button>
          </>
        }
      />

      {/* Summary */}
      {role === "admin" && !loading && data.length > 0 && (
        <StatGrid className="lg:grid-cols-6">
          <Stat label="Totales" value={count(summary.total)} />
          <Stat label={<><StrandDot strand={12} /> Gratis</>} value={count(summary.free)} />
          <Stat label={<><StrandDot strand={2} /> Pagadas</>} value={count(summary.paid)} />
          <Stat label="Ingresos" value={money(summary.revenueUSD)} sub={`${money(summary.revenueBCV)} BCV`} />
          <Stat label="Com. vendedor" value={money(summary.commUSD)} sub={`${money(summary.commBCV)} BCV`} />
          <Stat label="Com. instalador" value={money(summary.instCommUSD)} sub={`${money(summary.instCommBCV)} BCV`} />
        </StatGrid>
      )}

      {/* Search + Filters */}
      <div className="rounded-lg border bg-card">
        <div className="relative border-b">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            aria-label="Buscar instalaciones"
            placeholder="Buscar por cliente, vendedor, zona, plan, referencia..."
            value={filters.search}
            onChange={(e) => onChange("search", e.target.value)}
            className="h-10 w-full rounded-t-lg bg-transparent pr-11 pl-9 text-[13px] sm:pr-36 outline-none placeholder:text-muted-foreground focus-visible:bg-accent/40"
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { setFilters({ ...emptyFilters, zones: [] }); setSelectedWeek(""); }}
            className="absolute top-1/2 right-1.5 -translate-y-1/2"
            aria-label="Limpiar filtros"
          >
            <X /> <span className="hidden sm:inline">Limpiar filtros</span>
          </Button>
        </div>
        <div className="flex flex-wrap items-end gap-x-3 gap-y-3 px-3 py-3">
          <Field label="Semana">
            <NativeSelect
              className="w-full sm:w-[180px]"
              value={selectedWeek}
              onChange={(e) => {
                setSelectedWeek(e.target.value);
                if (e.target.value) {
                  setFilters((f) => ({ ...f, startDate: "", endDate: "" }));
                }
              }}
            >
              <option value="">Todas las semanas</option>
              {weeks.map((week) => (
                <option key={week.start.toISOString()} value={week.start.toISOString()}>
                  {week.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Desde">
            <Input
              type="date"
              value={filters.startDate}
              onChange={(e) => { onChange("startDate", e.target.value); setSelectedWeek(""); }}
              className="w-full sm:w-[136px]"
              disabled={!!selectedWeek}
            />
          </Field>
          <Field label="Hasta">
            <Input
              type="date"
              value={filters.endDate}
              onChange={(e) => { onChange("endDate", e.target.value); setSelectedWeek(""); }}
              className="w-full sm:w-[136px]"
              disabled={!!selectedWeek}
            />
          </Field>
          <Field label="Vendedor">
            <Select value={filters.seller || "all"} onValueChange={(v) => onChange("seller", v === "all" ? "" : v)}>
              <SelectTrigger className="w-full sm:w-[168px]"><SelectValue placeholder="Todos" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {filterOptions.sellers.map((s) => (
                  <SelectItem key={s} value={s}>
                    <StrandDot name={s} universe={filterOptions.sellers} />
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Zona">
            <MultiSelect
              options={filterOptions.zones}
              value={filters.zones}
              onValueChange={(v) => setFilters((f) => ({ ...f, zones: v }))}
            />
          </Field>
          <Field label="Moneda">
            <Select value={filters.currency || "all"} onValueChange={(v) => onChange("currency", v === "all" ? "" : v)}>
              <SelectTrigger className="w-full sm:w-[100px]"><SelectValue placeholder="Todas" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="BCV">BCV</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Instalación">
            <Select value={filters.installationType || "all"} onValueChange={(v) => onChange("installationType", v === "all" ? "" : v)}>
              <SelectTrigger className="w-full sm:w-[108px]"><SelectValue placeholder="Todas" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="FREE">Gratis</SelectItem>
                <SelectItem value="PAID">Pagada</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-lg border bg-card">
        {loading ? (
          <div className="space-y-2 p-4" aria-busy="true">
            {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-7 w-full" />)}
          </div>
        ) : sorted.length === 0 ? (
          <EmptyState
            icon={<Wrench />}
            title="No se encontraron instalaciones"
            description="Prueba otra semana, cambia la búsqueda o limpia los filtros."
          />
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <SortableHead label="Fecha" sortKey="transactionDate" currentKey={sortKey} dir={sortDir} onSort={handleSort} />
                <SortableHead label="Cliente" sortKey="customerName" currentKey={sortKey} dir={sortDir} onSort={handleSort} />
                <SortableHead label="Vendedor" sortKey="sellerName" currentKey={sortKey} dir={sortDir} onSort={handleSort} />
                <SortableHead label="Zona" sortKey="zone" currentKey={sortKey} dir={sortDir} onSort={handleSort} />
                <SortableHead label="Plan" sortKey="plan" currentKey={sortKey} dir={sortDir} onSort={handleSort} />
                <SortableHead label="Tipo" sortKey="installationType" currentKey={sortKey} dir={sortDir} onSort={handleSort} />
                <SortableHead label="Monto" sortKey="subscriptionAmount" currentKey={sortKey} dir={sortDir} onSort={handleSort} className="text-right" />
                <TableHead className="text-right">Cobro inst.</TableHead>
                <TableHead className="text-right">Com. vendedor</TableHead>
                <TableHead className="text-right">Com. instalador</TableHead>
                <SortableHead label="Pago" sortKey="paymentMethod" currentKey={sortKey} dir={sortDir} onSort={handleSort} />
                <TableHead>Referencia</TableHead>
                {role === "admin" && <TableHead className="sticky right-0 w-20 bg-muted pr-3 text-right shadow-[-1px_0_0_var(--border)]"><span className="sr-only">Acciones</span></TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((row) => (
                <TableRow key={row.id} className="group">
                  <TableCell className="text-muted-foreground">
                    {new Date(row.transactionDate).toLocaleDateString("es", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </TableCell>
                  <TableCell className="max-w-[13rem] truncate font-medium" title={row.customerName}>{row.customerName}</TableCell>
                  <TableCell>
                    <Link href={`/sellers/${row.sellerId}`} className="inline-flex items-center gap-2 whitespace-nowrap hover:underline">
                      <StrandDot name={row.sellerName} universe={filterOptions.sellers} />
                      {row.sellerName}
                    </Link>
                  </TableCell>
                  <TableCell><StrandLabel name={row.zone} universe={filterOptions.zones} /></TableCell>
                  <TableCell className="max-w-[11rem] truncate" title={row.plan}>{row.plan}</TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <StrandDot strand={row.installationType === "FREE" ? 12 : 2} />
                      {row.installationType === "FREE" ? "Gratis" : "Pagada"}
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-medium whitespace-nowrap">
                    {amount(row.expectedPrice ?? row.subscriptionAmount)}{" "}
                    <span className="text-2xs font-normal text-muted-foreground">{row.currency}</span>
                  </TableCell>
                  <TableCell className="text-right">{row.installationFee != null ? money(row.installationFee) : <span className="text-muted-foreground">—</span>}</TableCell>
                  <TableCell className="text-right">{money(row.sellerCommission)}</TableCell>
                  <TableCell className="text-right">{money(row.installerCommission)}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{row.paymentMethod || "—"}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{row.referenceCode || "—"}</TableCell>
                  {role === "admin" && (
                    <TableCell className="sticky right-0 bg-card pr-3 text-right shadow-[-1px_0_0_var(--border)] transition-colors group-hover:bg-accent">
                      <div className="flex items-center justify-end gap-0.5 opacity-60 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Editar instalación de ${row.customerName}`}
                          title="Editar instalación"
                          onClick={() => handleOpenEdit(row)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Eliminar instalación de ${row.customerName}`}
                          title="Eliminar instalación"
                          className="hover:bg-destructive/12 hover:text-destructive-foreground"
                          onClick={() => setDeleteTarget(row)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* New Installation Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar instalación" : "Nueva instalación"}</DialogTitle>
            <DialogDescription>{editingId ? "Actualizar el registro de instalación." : "Crear un nuevo registro de instalación."}</DialogDescription>
          </DialogHeader>

          {dialogLoading ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground">Cargando...</div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label>Fecha</Label>
                <Input
                  type="date"
                  value={form.transactionDate}
                  onChange={(e) => set("transactionDate", e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Nombre del Cliente</Label>
                <Input
                  placeholder="Nombre del cliente"
                  value={form.customerName}
                  onChange={(e) => set("customerName", e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Vendedor</Label>
                <Combobox
                  options={sellers.map((s) => ({ value: String(s.id), label: s.sellerName }))}
                  value={form.sellerId}
                  onValueChange={(v) => set("sellerId", v)}
                  placeholder="Seleccionar vendedor"
                  searchPlaceholder="Buscar vendedores..."
                  emptyMessage="No se encontraron vendedores."
                />
              </div>

              <div className="space-y-1.5">
                <Label>Zona</Label>
                <Combobox
                  options={[
                    ...zoneOptions.map((z) => ({ value: z, label: z })),
                    { value: "__custom", label: "+ Nueva zona..." },
                  ]}
                  value={form.zone}
                  onValueChange={(v) => set("zone", v)}
                  placeholder="Seleccionar zona"
                  searchPlaceholder="Buscar zonas..."
                  emptyMessage="No se encontraron zonas."
                />
                {form.zone === "__custom" && (
                  <Input
                    placeholder="Nombre de la nueva zona"
                    value={form.customZone}
                    onChange={(e) => set("customZone", e.target.value)}
                    required
                    className="mt-2"
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Plan</Label>
                <Select value={form.planId} onValueChange={(v) => set("planId", v)} required>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Seleccionar plan" /></SelectTrigger>
                  <SelectContent>
                    {plans.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.name}{p.price > 0 ? ` — $${p.price.toFixed(2)}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedPlan && selectedPlan.price > 0 && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Precio del plan: ${selectedPlan.price.toFixed(2)}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Tipo</Label>
                <Select value={form.installationType} onValueChange={(v) => set("installationType", v)}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FREE">Gratis</SelectItem>
                    <SelectItem value="PAID">Pagada</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {form.installationType === "PAID" && (
                <div className="space-y-1.5">
                  <Label>Cobro de Instalación (opcional)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Monto cobrado por instalación"
                    value={form.installationFee}
                    onChange={(e) => set("installationFee", e.target.value)}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label>Método de Pago</Label>
                <Select value={form.paymentMethod} onValueChange={(v) => set("paymentMethod", v)} required>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Seleccionar método de pago" /></SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((pm) => (
                      <SelectItem key={pm.value} value={pm.value}>
                        {pm.value}
                        <span className="ml-2 text-xs text-muted-foreground">{pm.currency}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Código de Referencia (opcional)</Label>
                <Input
                  placeholder="Código de referencia"
                  value={form.referenceCode}
                  onChange={(e) => set("referenceCode", e.target.value)}
                />
              </div>

              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? "Guardando..." : editingId ? "Guardar cambios" : "Crear instalación"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Eliminar instalación</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar la instalación de <strong>{deleteTarget?.customerName}</strong>? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Eliminando..." : "Eliminar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SortableHead({
  label,
  sortKey,
  currentKey,
  dir,
  onSort,
  className,
}: {
  label: string;
  sortKey: SortKey;
  currentKey: SortKey;
  dir: SortDir;
  onSort: (key: SortKey) => void;
  className?: string;
}) {
  const isActive = currentKey === sortKey;
  const Icon = isActive ? (dir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  return (
    <TableHead
      className={className}
      aria-sort={isActive ? (dir === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`inline-flex cursor-pointer items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 ${isActive ? "text-foreground" : ""}`}
      >
        {label}
        <Icon className={`size-3 ${isActive ? "opacity-90" : "opacity-35"}`} />
      </button>
    </TableHead>
  );
}
