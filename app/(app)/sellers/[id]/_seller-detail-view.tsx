"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WeekSelector } from "@/components/week-selector";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { getSellerDetail, getSellerAvailableWeeks, generateSellerReport, getBcvRate } from "@/lib/actions";
import { getAvailableWeeks, getLastCompleteWeek, type WeekRange } from "@/lib/week-utils";
import { ArrowLeft, FileText, Download, Loader2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { PageHeader, Panel, StatGrid, Stat, SplitBar, InlineBar, Skeleton, EmptyState } from "@/components/app-ui";
import { StrandDot, StrandLabel } from "@/components/strand";
import { axisProps, gridProps, ChartTooltip, cursorFill } from "@/components/chart-theme";
import { strandFor, strandVar } from "@/lib/fiber";
import { useStrandUniverse } from "@/components/use-strand-universe";
import { money, amount, count } from "@/lib/format";

type SellerDetailData = Awaited<ReturnType<typeof getSellerDetail>>;

export function SellerDetailView() {
  const params = useParams();
  const sellerId = Number(params.id);

  const [weeks, setWeeks] = useState<WeekRange[]>([]);
  const [selectedWeek, setSelectedWeek] = useState<WeekRange | null>(null);
  const [data, setData] = useState<SellerDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [bcvRate, setBcvRate] = useState<number>(0);
  const universe = useStrandUniverse();

  useEffect(() => {
    getBcvRate().then((r) => setBcvRate(r.rate));
  }, []);

  useEffect(() => {
    getSellerAvailableWeeks(sellerId).then((dates) => {
      const available = getAvailableWeeks(dates.map((d) => new Date(d)));
      setWeeks(available);
      setSelectedWeek(getLastCompleteWeek(available));
    });
  }, [sellerId]);

  const loadData = useCallback(async () => {
    setLoading(true);
    const detail = await getSellerDetail(
      sellerId,
      selectedWeek ? selectedWeek.start.toISOString() : undefined,
      selectedWeek ? selectedWeek.end.toISOString() : undefined
    );
    setData(detail);
    setLoading(false);
  }, [sellerId, selectedWeek]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDownloadPdf = async () => {
    if (!selectedWeek || !data) return;
    setPdfLoading(true);
    try {
      const base64 = await generateSellerReport(
        sellerId,
        selectedWeek.start.toISOString(),
        selectedWeek.end.toISOString(),
        selectedWeek.label
      );
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${data.sellerName}_${selectedWeek.label.replace(/\s/g, "_")}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setPdfLoading(false);
    }
  };

  const zoneMax = data?.byZone?.reduce((m, z) => Math.max(m, z.count), 0) ?? 0;

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <Link
          href="/sellers"
          className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> Vendedores
        </Link>
        <PageHeader
          title={
            <span className="inline-flex items-center gap-2.5">
              {data?.sellerName && <StrandDot name={data.sellerName} universe={universe.sellers} className="size-3" />}
              {data?.sellerName ?? "Cargando..."}
            </span>
          }
          actions={
            <>
              <Button
                variant="outline"
                onClick={() => setReportOpen(true)}
                disabled={!selectedWeek || !data || data.totalSales === 0}
              >
                <FileText /> Ver reporte
              </Button>
              <Button onClick={handleDownloadPdf} disabled={!selectedWeek || pdfLoading}>
                {pdfLoading ? <Loader2 className="animate-spin" /> : <Download />}
                {pdfLoading ? "Generando..." : "Descargar PDF"}
              </Button>
            </>
          }
        />
      </div>

      <div className="rounded-lg border bg-card px-3 py-3">
        <WeekSelector weeks={weeks} selectedWeek={selectedWeek} onSelect={setSelectedWeek} />
      </div>

      {loading ? (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-[86px] w-full rounded-lg" />
          <div className="grid gap-4 lg:grid-cols-3">
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
          </div>
        </div>
      ) : !data || data.totalSales === 0 ? (
        <Panel>
          <EmptyState
            icon={<FileText />}
            title="Sin ventas para esta selección"
            description="Elige otra semana o una fecha dentro del período activo del vendedor."
          />
        </Panel>
      ) : (
        <>
          <StatGrid className="lg:grid-cols-5">
            <Stat label="Ventas totales" value={count(data.totalSales)} />
            <Stat label={<><StrandDot strand={12} /> Gratis</>} value={count(data.freeCount)} />
            <Stat label={<><StrandDot strand={2} /> Pagadas</>} value={count(data.paidCount)} />
            <Stat label="Comisión USD" value={money(data.commissionUSD)} />
            <Stat label="Comisión BCV" value={money(data.commissionBCV)} className="col-span-2 md:col-span-1" />
          </StatGrid>

          {/* Bs Conversion (only BCV commissions) */}
          {bcvRate > 0 && data.commissionBCV > 0 && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-warning/30 bg-warning/[0.07] px-4 py-3 text-[13px]">
              <span className="font-medium">Comisión BCV en bolívares</span>
              <span className="text-muted-foreground tabular-nums">
                {money(data.commissionBCV)} × {amount(bcvRate)} Bs/$ (tasa BCV)
              </span>
              <span className="ml-auto text-lg font-semibold text-warning-foreground tabular-nums">
                {amount(data.commissionBCV * bcvRate)} Bs
              </span>
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-3">
            {data.byPlan.length > 0 && (
              <Panel title="Ventas por plan">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={data.byPlan} margin={{ left: -20, right: 4, top: 4, bottom: 0 }}>
                    <CartesianGrid {...gridProps} />
                    <XAxis dataKey="name" {...axisProps} interval={0} />
                    <YAxis {...axisProps} allowDecimals={false} />
                    <Tooltip cursor={cursorFill} content={<ChartTooltip />} />
                    <Bar dataKey="count" name="Ventas" fill={strandVar(1)} radius={[4, 4, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </Panel>
            )}

            {data.byZone.length > 0 && (
              <Panel title="Ventas por zona" bodyClassName="p-0">
                <ul className="divide-y">
                  {[...data.byZone].sort((x, y) => y.count - x.count).map((z) => (
                    <li key={z.name} className="grid grid-cols-[minmax(0,8rem)_1fr_2.5rem] items-center gap-3 px-4 py-2 text-[13px]">
                      <StrandLabel name={z.name} universe={universe.zones} />
                      <InlineBar value={z.count} max={zoneMax} strand={strandFor(z.name, universe.zones)} />
                      <span className="text-right font-medium tabular-nums">{z.count}</span>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}

            <Panel title="Gratis vs pagadas">
              <SplitBar
                format={count}
                items={[
                  { name: "Gratis", value: data.freeCount, strand: 12 },
                  { name: "Pagadas", value: data.paidCount, strand: 2 },
                ]}
              />
            </Panel>
          </div>

          <Panel title="Transacciones" description={`${data.transactions.length} en el período`} bodyClassName="p-0">
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Zona</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Moneda</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                  <TableHead className="text-right">Cobro inst.</TableHead>
                  <TableHead className="text-right">Comisión</TableHead>
                  <TableHead>Pago</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.transactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="text-muted-foreground">
                      {new Date(tx.transactionDate).toLocaleDateString("es", {
                        month: "short", day: "numeric", year: "numeric",
                      })}
                    </TableCell>
                    <TableCell className="font-medium">{tx.customerName}</TableCell>
                    <TableCell><StrandLabel name={tx.zone} universe={universe.zones} /></TableCell>
                    <TableCell>{tx.plan}</TableCell>
                    <TableCell>
                      <Badge variant={tx.installationType === "FREE" ? "secondary" : "default"}>
                        {tx.installationType === "FREE" ? "Gratis" : "Pagada"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{tx.currency}</TableCell>
                    <TableCell className="text-right">{money(tx.subscriptionAmount)}</TableCell>
                    <TableCell className="text-right">{tx.installationFee != null ? money(tx.installationFee) : <span className="text-muted-foreground">—</span>}</TableCell>
                    <TableCell className="text-right font-medium">{money(tx.sellerCommission)}</TableCell>
                    <TableCell className="text-muted-foreground">{tx.paymentMethod}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>

          {/* Report Dialog */}
          <Dialog open={reportOpen} onOpenChange={setReportOpen}>
            <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-lg">
                  Reporte semanal — {data.sellerName}
                </DialogTitle>
                <DialogDescription asChild>
                  <div className="flex items-center gap-3 pt-1">
                    <select
                      className="h-7 cursor-pointer rounded-md border border-input bg-card px-2 text-xs outline-none hover:border-border-strong focus-visible:ring-2 focus-visible:ring-ring/25 dark:bg-white/[0.02]"
                      value={selectedWeek?.start.toISOString() ?? ""}
                      onChange={(e) => {
                        const week = weeks.find((w) => w.start.toISOString() === e.target.value);
                        if (week) setSelectedWeek(week);
                      }}
                    >
                      {weeks.map((week) => (
                        <option key={week.start.toISOString()} value={week.start.toISOString()}>
                          {week.label}
                        </option>
                      ))}
                    </select>
                    {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
                  </div>
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5 overflow-y-auto pr-1 flex-1 min-h-0">
                {/* Summary */}
                <StatGrid className="md:grid-cols-4">
                  <Stat label="Ventas" value={count(data.totalSales)} />
                  <Stat label={<><StrandDot strand={12} /> Gratis</>} value={count(data.freeCount)} />
                  <Stat label={<><StrandDot strand={2} /> Pagadas</>} value={count(data.paidCount)} />
                  <Stat label="Comisión" value={money(data.commissionUSD)} sub={`${money(data.commissionBCV)} BCV`} />
                </StatGrid>

                {bcvRate > 0 && data.commissionBCV > 0 && (
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-warning/30 bg-warning/[0.07] px-4 py-3 text-[13px]">
                    <span className="font-medium">Comisión BCV en bolívares</span>
                    <span className="text-muted-foreground tabular-nums">{money(data.commissionBCV)} × {amount(bcvRate)} Bs/$</span>
                    <span className="ml-auto text-base font-semibold text-warning-foreground tabular-nums">{amount(data.commissionBCV * bcvRate)} Bs</span>
                  </div>
                )}

                {/* Plan & Zone side by side */}
                {(data.byPlan.length > 0 || data.byZone.length > 0) && (
                  <div className="grid grid-cols-2 gap-3">
                    {data.byPlan.length > 0 && (
                      <div>
                        <h4 className="mb-1.5 text-xs font-medium text-muted-foreground">Por plan</h4>
                        <div className="rounded-lg border overflow-hidden">
                          <Table>
                            <TableBody>
                              {data.byPlan.map((p) => (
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
                    {data.byZone.length > 0 && (
                      <div>
                        <h4 className="mb-1.5 text-xs font-medium text-muted-foreground">Por zona</h4>
                        <div className="rounded-lg border overflow-hidden">
                          <Table>
                            <TableBody>
                              {data.byZone.map((z) => (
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

                {/* Transactions - compact */}
                <div>
                  <h4 className="mb-1.5 text-xs font-medium text-muted-foreground">Transacciones ({data.transactions.length})</h4>
                  <div className="rounded-lg border overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50 text-[11px]">
                          <TableHead className="py-1.5 px-2">Fecha</TableHead>
                          <TableHead className="py-1.5 px-2">Cliente</TableHead>
                          <TableHead className="py-1.5 px-2">Plan</TableHead>
                          <TableHead className="py-1.5 px-2">Tipo</TableHead>
                          <TableHead className="py-1.5 px-2 text-right">Monto</TableHead>
                          <TableHead className="py-1.5 px-2 text-right">Cobro Inst.</TableHead>
                          <TableHead className="py-1.5 px-2 text-right">Com.</TableHead>
                          <TableHead className="py-1.5 px-2">Pago</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.transactions.map((tx) => (
                          <TableRow key={tx.id} className="text-xs">
                            <TableCell className="py-1.5 px-2 whitespace-nowrap">
                              {new Date(tx.transactionDate).toLocaleDateString("es", {
                                month: "short", day: "numeric",
                              })}
                            </TableCell>
                            <TableCell className="py-1.5 px-2 max-w-[140px] truncate">{tx.customerName}</TableCell>
                            <TableCell className="py-1.5 px-2 whitespace-nowrap">{tx.plan}</TableCell>
                            <TableCell className="py-1.5 px-2">
                              <Badge variant={tx.installationType === "FREE" ? "secondary" : "default"}>{tx.installationType === "FREE" ? "Gratis" : "Pagada"}</Badge>
                            </TableCell>
                            <TableCell className="py-1.5 px-2 text-right font-mono">${tx.subscriptionAmount.toFixed(2)}</TableCell>
                            <TableCell className="py-1.5 px-2 text-right font-mono">{tx.installationFee != null ? `$${tx.installationFee.toFixed(2)}` : "—"}</TableCell>
                            <TableCell className="py-1.5 px-2 text-right font-mono">${tx.sellerCommission.toFixed(2)}</TableCell>
                            <TableCell className="py-1.5 px-2">{tx.paymentMethod}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </div>

              <DialogFooter className="pt-3 border-t">
                <Button variant="outline" size="sm" onClick={() => setReportOpen(false)}>
                  Cerrar
                </Button>
                <Button size="sm" onClick={handleDownloadPdf} disabled={pdfLoading} className="gap-1.5">
                  {pdfLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                  {pdfLoading ? "Generando..." : "Descargar PDF"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}
