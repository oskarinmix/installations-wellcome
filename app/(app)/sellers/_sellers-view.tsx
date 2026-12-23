"use client";

import { PageHeader, Field, NativeSelect, Skeleton, EmptyState, InlineBar, StatGrid, Stat } from "@/components/app-ui";
import { SortableHead } from "@/components/sortable-head";
import { StrandDot, StrandLabel } from "@/components/strand";
import { strandFor } from "@/lib/fiber";
import { useStrandUniverse } from "@/components/use-strand-universe";
import { money, amount, count } from "@/lib/format";
import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { getAllSellers, getSellerDetail, generateSellerReport, getAllAvailableWeeks, createSeller, updateSeller, getCurrentUserRole, getBcvRate, getCommissionRules, assignRuleToSeller } from "@/lib/actions";
import { getAvailableWeeks, getLastCompleteWeek, type WeekRange } from "@/lib/week-utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Users, ChevronLeft, ChevronRight, FileText, Download, Loader2, Plus, Pencil } from "lucide-react";
import { toast } from "sonner";

type SellerRow = Awaited<ReturnType<typeof getAllSellers>>[number];
type SellerDetailData = Awaited<ReturnType<typeof getSellerDetail>>;
type SortKey = "id" | "sellerName" | "totalSales" | "commissionUSD" | "commissionBCV" | "lastActive";
type SortDir = "asc" | "desc";

export function SellersView() {
  const router = useRouter();
  const [sellers, setSellers] = useState<SellerRow[]>([]);
  const universe = useStrandUniverse();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("totalSales");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [minSales, setMinSales] = useState("");

  // Week selection
  const [weeks, setWeeks] = useState<WeekRange[]>([]);
  const [selectedWeek, setSelectedWeek] = useState<WeekRange | null>(null);

  // Report dialog
  const [reportOpen, setReportOpen] = useState(false);
  const [reportSellerId, setReportSellerId] = useState<number | null>(null);
  const [reportData, setReportData] = useState<SellerDetailData | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

  // Create/Edit seller dialog
  const [sellerDialogOpen, setSellerDialogOpen] = useState(false);
  const [editingSeller, setEditingSeller] = useState<{ id: number; name: string; pin: string | null; commissionRuleId: number | null } | null>(null);
  const [sellerName, setSellerName] = useState("");
  const [sellerPin, setSellerPin] = useState("");
  const [sellerRuleId, setSellerRuleId] = useState<number | null>(null);
  const [sellerSaving, setSellerSaving] = useState(false);
  const [role, setRole] = useState<"admin" | "agent" | "cashier" | null>(null);
  const [bcvRate, setBcvRate] = useState<number>(0);

  type CommissionRuleOption = { id: number; name: string };
  const [commissionRules, setCommissionRules] = useState<CommissionRuleOption[]>([]);

  const loadSellers = useCallback(async (week?: WeekRange | null) => {
    setLoading(true);
    const data = await getAllSellers(
      week ? week.start.toISOString() : undefined,
      week ? week.end.toISOString() : undefined,
    );
    setSellers(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    getCurrentUserRole().then((res) => {
      const r = res?.role ?? null;
      setRole(r);
      if (r === "admin") {
        getCommissionRules().then((data) =>
          setCommissionRules(data.map((r) => ({ id: r.id, name: r.name })))
        );
      }
    });
    getBcvRate().then((r) => setBcvRate(r.rate));
    getAllAvailableWeeks().then((dates) => {
      const available = getAvailableWeeks(dates.map((d) => new Date(d)));
      setWeeks(available);
      const lastWeek = getLastCompleteWeek(available);
      setSelectedWeek(lastWeek);
      loadSellers(lastWeek);
    });
  }, [loadSellers, router]);

  // Reload sellers when week changes
  useEffect(() => {
    if (weeks.length > 0) {
      loadSellers(selectedWeek);
    }
  }, [selectedWeek, weeks.length, loadSellers]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "sellerName" ? "asc" : "desc");
    }
  };

  const filtered = useMemo(() => {
    let result = sellers;

    if (search) {
      const q = search.toLowerCase();
      result = result.filter((s) => s.sellerName.toLowerCase().includes(q));
    }

    if (minSales) {
      const min = Number(minSales);
      if (!isNaN(min)) result = result.filter((s) => s.totalSales >= min);
    }

    const copy = [...result];
    copy.sort((a, b) => {
      let aVal: string | number = a[sortKey] as string | number;
      let bVal: string | number = b[sortKey] as string | number;

      if (sortKey === "lastActive") {
        aVal = a.lastActive ? new Date(a.lastActive).getTime() : 0;
        bVal = b.lastActive ? new Date(b.lastActive).getTime() : 0;
      }

      if (typeof aVal === "string" && typeof bVal === "string") {
        const cmp = aVal.localeCompare(bVal, undefined, { sensitivity: "base" });
        return sortDir === "asc" ? cmp : -cmp;
      }

      if ((aVal as number) < (bVal as number)) return sortDir === "asc" ? -1 : 1;
      if ((aVal as number) > (bVal as number)) return sortDir === "asc" ? 1 : -1;
      return 0;
    });

    return copy;
  }, [sellers, search, minSales, sortKey, sortDir]);

  // Load report for a given seller + week
  const loadReportForSeller = useCallback(async (sellerId: number, week: WeekRange) => {
    setReportSellerId(sellerId);
    setReportLoading(true);
    const detail = await getSellerDetail(
      sellerId,
      week.start.toISOString(),
      week.end.toISOString()
    );
    setReportData(detail);
    setReportLoading(false);
  }, []);

  // Open report dialog for a seller
  const openReport = useCallback(async (sellerId: number) => {
    if (!selectedWeek) return;
    setReportOpen(true);
    loadReportForSeller(sellerId, selectedWeek);
  }, [selectedWeek, loadReportForSeller]);

  // Reload report when week changes inside dialog
  const reloadReport = useCallback(async (week: WeekRange) => {
    if (!reportSellerId) return;
    setSelectedWeek(week);
    loadReportForSeller(reportSellerId, week);
  }, [reportSellerId, loadReportForSeller]);

  // Navigate to prev/next seller in the filtered list
  const currentSellerIndex = filtered.findIndex((s) => s.id === reportSellerId);
  const prevSeller = currentSellerIndex > 0 ? filtered[currentSellerIndex - 1] : null;
  const nextSeller = currentSellerIndex >= 0 && currentSellerIndex < filtered.length - 1 ? filtered[currentSellerIndex + 1] : null;

  const goToSeller = useCallback((sellerId: number) => {
    if (!selectedWeek) return;
    loadReportForSeller(sellerId, selectedWeek);
  }, [selectedWeek, loadReportForSeller]);

  const handleDownloadPdf = async () => {
    if (!selectedWeek || !reportSellerId || !reportData) return;
    setPdfLoading(true);
    try {
      const base64 = await generateSellerReport(
        reportSellerId,
        selectedWeek.start.toISOString(),
        selectedWeek.end.toISOString(),
        selectedWeek.label
      );
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${reportData.sellerName}_${selectedWeek.label.replace(/\s/g, "_")}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Reporte descargado correctamente");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al generar reporte");
    } finally {
      setPdfLoading(false);
    }
  };

  // Create/Edit seller handlers
  const openCreateSeller = () => {
    setEditingSeller(null);
    setSellerName("");
    setSellerPin("");
    setSellerRuleId(null);
    setSellerDialogOpen(true);
  };

  const openEditSeller = (seller: SellerRow) => {
    setEditingSeller({ id: seller.id, name: seller.sellerName, pin: seller.pin ?? null, commissionRuleId: seller.commissionRuleId ?? null });
    setSellerName(seller.sellerName);
    setSellerPin(seller.pin ?? "");
    setSellerRuleId(seller.commissionRuleId ?? null);
    setSellerDialogOpen(true);
  };

  const handleSaveSeller = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sellerName.trim()) return;
    setSellerSaving(true);
    try {
      if (editingSeller) {
        await updateSeller(editingSeller.id, sellerName, sellerPin || undefined);
        await assignRuleToSeller(editingSeller.id, sellerRuleId);
      } else {
        const newId = await createSeller(sellerName, sellerPin || undefined);
        if (sellerRuleId !== null) await assignRuleToSeller(newId, sellerRuleId);
      }
      setSellerDialogOpen(false);
      toast.success(editingSeller ? "Vendedor actualizado correctamente" : "Vendedor creado correctamente");
      loadSellers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar vendedor");
    } finally {
      setSellerSaving(false);
    }
  };

  const sellerUniverse = universe.sellers.length ? universe.sellers : sellers.map((s) => s.sellerName);
  const salesMax = filtered.reduce((m, s) => Math.max(m, s.totalSales), 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Vendedores"
        description={loading ? "Cargando vendedores..." : `${count(filtered.length)} vendedor${filtered.length !== 1 ? "es" : ""} · clic en una fila para ver el detalle`}
        actions={
          role === "admin" && (
            <Button onClick={openCreateSeller}>
              <Plus /> Nuevo vendedor
            </Button>
          )
        }
      />

      {/* Search, Filters & Week */}
      <div className="flex flex-wrap items-end gap-x-3 gap-y-3 rounded-lg border bg-card px-3 py-3">
        <Field label="Buscar" className="w-full sm:w-64">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Nombre del vendedor..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8" />
          </div>
        </Field>
        <Field label="Ventas mín." className="w-28">
          <Input type="number" min="0" placeholder="0" value={minSales} onChange={(e) => setMinSales(e.target.value)} />
        </Field>
        <Field label="Semana del reporte">
          <NativeSelect
            className="w-full sm:w-[210px]"
            value={selectedWeek?.start.toISOString() ?? ""}
            onChange={(e) => {
              const week = weeks.find((w) => w.start.toISOString() === e.target.value);
              setSelectedWeek(week ?? null);
            }}
          >
            <option value="">Seleccionar semana...</option>
            {weeks.map((week) => (
              <option key={week.start.toISOString()} value={week.start.toISOString()}>
                {week.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>

      <div className="overflow-hidden rounded-lg border bg-card">
        {loading ? (
          <div className="space-y-2 p-4" aria-busy="true">
            {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-7 w-full" />)}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users />}
            title={sellers.length === 0 ? "Aún no hay vendedores" : "Ningún vendedor coincide"}
            description={sellers.length === 0 ? "Sube datos primero o crea un vendedor." : "Ajusta la búsqueda o el mínimo de ventas."}
          />
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <SortableHead label="#" sortKey="id" current={sortKey} dir={sortDir} onSort={handleSort} className="w-14" />
                <SortableHead label="Nombre" sortKey="sellerName" current={sortKey} dir={sortDir} onSort={handleSort} />
                <TableHead>Regla</TableHead>
                <SortableHead label="Ventas" sortKey="totalSales" current={sortKey} dir={sortDir} onSort={handleSort} />
                <TableHead className="hidden w-[18%] lg:table-cell"><span className="sr-only">Proporción</span></TableHead>
                <SortableHead label="Com. USD" sortKey="commissionUSD" current={sortKey} dir={sortDir} onSort={handleSort} className="text-right" />
                <SortableHead label="Com. BCV" sortKey="commissionBCV" current={sortKey} dir={sortDir} onSort={handleSort} className="text-right" />
                <SortableHead label="Última act." sortKey="lastActive" current={sortKey} dir={sortDir} onSort={handleSort} />
                <TableHead className="w-24 text-right"><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((seller) => {
                const strand = strandFor(seller.sellerName, sellerUniverse);
                return (
                <TableRow
                  key={seller.id}
                  className="group cursor-pointer"
                  onClick={() => router.push(`/sellers/${seller.id}`)}
                >
                  <TableCell className="font-mono text-xs text-muted-foreground">{seller.id}</TableCell>
                  <TableCell className="font-medium">
                    <span className="inline-flex items-center gap-2">
                      <StrandDot strand={strand} />
                      {seller.sellerName}
                    </span>
                  </TableCell>
                  <TableCell>
                    {seller.commissionRuleName ? (
                      <Badge variant="outline">{seller.commissionRuleName}</Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">Global</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="font-semibold">{count(seller.totalSales)}</span>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {seller.freeCount} gratis · {seller.paidCount} pagadas
                    </span>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <InlineBar value={seller.totalSales} max={salesMax} strand={strand} />
                  </TableCell>
                  <TableCell className="text-right">{money(seller.commissionUSD)}</TableCell>
                  <TableCell className="text-right">{money(seller.commissionBCV)}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {seller.lastActive
                      ? new Date(seller.lastActive).toLocaleDateString("es", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Reporte semanal de ${seller.sellerName}`}
                        title={selectedWeek ? `Ver reporte de ${selectedWeek.label}` : "Selecciona una semana primero"}
                        disabled={!selectedWeek}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (selectedWeek) openReport(seller.id);
                        }}
                      >
                        <FileText />
                      </Button>
                      {role === "admin" && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Editar ${seller.sellerName}`}
                          title="Editar vendedor"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditSeller(seller);
                          }}
                        >
                          <Pencil />
                        </Button>
                      )}
                      <ChevronRight className="size-4 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </div>
                  </TableCell>
                </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Report Dialog */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <button
                disabled={!prevSeller || reportLoading}
                onClick={() => prevSeller && goToSeller(prevSeller.id)}
                className="inline-flex items-center justify-center rounded-md p-1 hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title={prevSeller ? `${prevSeller.sellerName}` : "No hay vendedor anterior"}
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <span className="flex-1">{reportData?.sellerName ?? "Cargando..."}</span>
              <button
                disabled={!nextSeller || reportLoading}
                onClick={() => nextSeller && goToSeller(nextSeller.id)}
                className="inline-flex items-center justify-center rounded-md p-1 hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title={nextSeller ? `${nextSeller.sellerName}` : "No hay siguiente vendedor"}
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </DialogTitle>
            <DialogDescription asChild>
              <div className="flex items-center gap-3 pt-1">
                <select
                  className="h-7 cursor-pointer rounded-md border border-input bg-card px-2 text-xs outline-none hover:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25 dark:bg-white/[0.02]"
                  value={selectedWeek?.start.toISOString() ?? ""}
                  onChange={(e) => {
                    const week = weeks.find((w) => w.start.toISOString() === e.target.value);
                    if (week) reloadReport(week);
                  }}
                >
                  {weeks.map((week) => (
                    <option key={week.start.toISOString()} value={week.start.toISOString()}>
                      {week.label}
                    </option>
                  ))}
                </select>
                {reportLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
              </div>
            </DialogDescription>
          </DialogHeader>

          {reportLoading ? (
            <div className="flex flex-col items-center py-12 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin mb-3" />
              <p className="text-sm">Cargando reporte...</p>
            </div>
          ) : !reportData || reportData.totalSales === 0 ? (
            <div className="flex flex-col items-center py-12 text-muted-foreground">
              <p className="text-sm">Sin ventas para este vendedor en la semana seleccionada.</p>
            </div>
          ) : (
            <div className="space-y-5 overflow-y-auto pr-1 flex-1 min-h-0">
              {/* Summary */}
              <StatGrid className="md:grid-cols-4">
                <Stat label="Ventas" value={count(reportData.totalSales)} />
                <Stat label={<><StrandDot strand={12} /> Gratis</>} value={count(reportData.freeCount)} />
                <Stat label={<><StrandDot strand={2} /> Pagadas</>} value={count(reportData.paidCount)} />
                <Stat label="Comisión" value={money(reportData.commissionUSD)} sub={`${money(reportData.commissionBCV)} BCV`} />
              </StatGrid>

              {/* Bs Conversion (only BCV) */}
              {bcvRate > 0 && reportData.commissionBCV > 0 && (
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-warning/30 bg-warning/[0.07] px-4 py-3 text-[13px]">
                  <span className="font-medium">Comisión BCV en bolívares</span>
                  <span className="text-muted-foreground">
                    {money(reportData.commissionBCV)} × {amount(bcvRate)} Bs/$
                  </span>
                  <span className="ml-auto text-base font-semibold text-warning-foreground tabular-nums">
                    {amount(reportData.commissionBCV * bcvRate)} Bs
                  </span>
                </div>
              )}

              {/* Plan & Zone side by side */}
              {(reportData.byPlan.length > 0 || reportData.byZone.length > 0) && (
                <div className="grid grid-cols-2 gap-3">
                  {reportData.byPlan.length > 0 && (
                    <div>
                      <h4 className="mb-1.5 text-xs font-medium text-muted-foreground">Por plan</h4>
                      <div className="rounded-lg border overflow-hidden">
                        <Table>
                          <TableBody>
                            {reportData.byPlan.map((p) => (
                              <TableRow key={p.name} className="text-xs">
                                <TableCell className="py-1.5 px-2">{p.name}</TableCell>
                                <TableCell className="py-1.5 px-2 text-right font-mono">{p.count}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  )}
                  {reportData.byZone.length > 0 && (
                    <div>
                      <h4 className="mb-1.5 text-xs font-medium text-muted-foreground">Por zona</h4>
                      <div className="rounded-lg border overflow-hidden">
                        <Table>
                          <TableBody>
                            {reportData.byZone.map((z) => (
                              <TableRow key={z.name} className="text-xs">
                                <TableCell className="py-1.5 px-2"><StrandLabel name={z.name} universe={universe.zones} /></TableCell>
                                <TableCell className="py-1.5 px-2 text-right font-mono">{z.count}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Transactions */}
              <div>
                <h4 className="mb-1.5 text-xs font-medium text-muted-foreground">Transacciones ({reportData.transactions.length})</h4>
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50 text-[11px]">
                        <TableHead className="py-1.5 px-2">Fecha</TableHead>
                        <TableHead className="py-1.5 px-2">Cliente</TableHead>
                        <TableHead className="py-1.5 px-2">Plan</TableHead>
                        <TableHead className="py-1.5 px-2">Tipo</TableHead>
                        <TableHead className="py-1.5 px-2 text-right">Monto</TableHead>
                        <TableHead className="py-1.5 px-2 text-right">Com.</TableHead>
                        <TableHead className="py-1.5 px-2">Pago</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reportData.transactions.map((tx) => (
                        <TableRow key={tx.id} className="text-xs">
                          <TableCell className="py-1.5 px-2 whitespace-nowrap">
                            {new Date(tx.transactionDate).toLocaleDateString("es", {
                              month: "short", day: "numeric",
                            })}
                          </TableCell>
                          <TableCell className="py-1.5 px-2 max-w-[140px] truncate">{tx.customerName}</TableCell>
                          <TableCell className="py-1.5 px-2 whitespace-nowrap">{tx.plan}</TableCell>
                          <TableCell className="py-1.5 px-2">
                            <Badge variant={tx.installationType === "FREE" ? "secondary" : "default"}>
                              {tx.installationType === "FREE" ? "Gratis" : "Pagada"}
                            </Badge>
                          </TableCell>
                          <TableCell className="py-1.5 px-2 text-right font-mono">${tx.subscriptionAmount.toFixed(2)}</TableCell>
                          <TableCell className="py-1.5 px-2 text-right font-mono">${tx.sellerCommission.toFixed(2)}</TableCell>
                          <TableCell className="py-1.5 px-2">{tx.paymentMethod}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="pt-3 border-t">
            <Button variant="outline" size="sm" onClick={() => setReportOpen(false)}>
              Cerrar
            </Button>
            <Button
              size="sm"
              onClick={handleDownloadPdf}
              disabled={pdfLoading || !reportData || reportData.totalSales === 0}
              className="gap-1.5"
            >
              {pdfLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              {pdfLoading ? "Generando..." : "Descargar PDF"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create/Edit Seller Dialog */}
      <Dialog open={sellerDialogOpen} onOpenChange={setSellerDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingSeller ? "Editar vendedor" : "Nuevo vendedor"}</DialogTitle>
            <DialogDescription>
              {editingSeller ? "Actualizar el nombre del vendedor." : "Agregar un nuevo vendedor al sistema."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveSeller} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="sellerName">Nombre del Vendedor</Label>
              <Input
                id="sellerName"
                placeholder="Ingresa el nombre del vendedor"
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="sellerPin">PIN (4 dígitos)</Label>
              <Input
                id="sellerPin"
                type="password"
                placeholder="e.g. 1234"
                value={sellerPin}
                onChange={(e) => setSellerPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                maxLength={4}
                inputMode="numeric"
              />
              <p className="text-xs text-muted-foreground">
                Usado por el vendedor para acceder a la página de consulta pública.
              </p>
            </div>
            {commissionRules.length > 0 && (
              <div className="space-y-1">
                <Label htmlFor="sellerRule">Regla de Comisión</Label>
                <Select
                  value={sellerRuleId !== null ? String(sellerRuleId) : "global"}
                  onValueChange={(v) => setSellerRuleId(v === "global" ? null : Number(v))}
                >
                  <SelectTrigger id="sellerRule" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="global">Global (por defecto)</SelectItem>
                    {commissionRules.map((r) => (
                      <SelectItem key={r.id} value={String(r.id)}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" type="button" onClick={() => setSellerDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={sellerSaving || !sellerName.trim()}>
                {sellerSaving ? "Guardando..." : editingSeller ? "Guardar Cambios" : "Crear Vendedor"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
