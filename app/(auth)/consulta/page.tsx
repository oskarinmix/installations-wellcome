"use client";

import { StatGrid, Stat } from "@/components/app-ui";
import { StrandDot } from "@/components/strand";
import { money, amount } from "@/lib/format";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  consultaLogin,
  consultaLogout,
  consultaReport,
  consultaWeeks,
  consultaGenerateReport,
  consultaBcvRate,
} from "@/lib/actions/consulta";
import { getAvailableWeeks, getLastCompleteWeek, type WeekRange } from "@/lib/week-utils";
import { Loader2, Download, LogOut, KeyRound, ShieldCheck, CalendarDays, TrendingUp } from "lucide-react";

type SellerDetailData = Awaited<ReturnType<typeof consultaReport>>;

export default function ConsultPage() {
  // Auth
  const [sellerId, setSellerId] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [verifying, setVerifying] = useState(false);

  // Session
  const [authenticated, setAuthenticated] = useState(false);
  const [authedSellerId, setAuthedSellerId] = useState<number | null>(null);
  const [sellerName, setSellerName] = useState("");

  // Report
  const [weeks, setWeeks] = useState<WeekRange[]>([]);
  const [selectedWeek, setSelectedWeek] = useState<WeekRange | null>(null);
  const [reportData, setReportData] = useState<SellerDetailData | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [bcvRate, setBcvRate] = useState<number>(0);

  const loadReport = useCallback(async (week: WeekRange) => {
    setReportLoading(true);
    try {
      const detail = await consultaReport(week.start.toISOString(), week.end.toISOString());
      setReportData(detail);
    } finally {
      setReportLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    consultaBcvRate().then((r) => setBcvRate(r.rate));
  }, [authenticated]);

  useEffect(() => {
    if (!authedSellerId) return;
    consultaWeeks().then((dates) => {
      const available = getAvailableWeeks(dates.map((d) => new Date(d)));
      setWeeks(available);
      const lastWeek = getLastCompleteWeek(available);
      setSelectedWeek(lastWeek);
      if (lastWeek) loadReport(lastWeek);
    });
  }, [authedSellerId, loadReport]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const id = parseInt(sellerId, 10);
    if (isNaN(id) || id <= 0) {
      setError("Ingresa un ID de vendedor válido.");
      return;
    }
    if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      setError("El PIN debe tener exactamente 4 dígitos.");
      return;
    }
    setVerifying(true);
    try {
      const result = await consultaLogin(id, pin);
      if (result.ok) {
        setAuthedSellerId(result.sellerId);
        setSellerName(result.sellerName);
        setAuthenticated(true);
      } else {
        setError(result.error);
      }
    } catch {
      setError("Ocurrió un error. Intenta de nuevo.");
    } finally {
      setVerifying(false);
    }
  };

  const handleWeekChange = (weekIso: string) => {
    const week = weeks.find((w) => w.start.toISOString() === weekIso);
    if (week) {
      setSelectedWeek(week);
      loadReport(week);
    }
  };

  const handleDownloadPdf = async () => {
    if (!selectedWeek || !authedSellerId || !reportData) return;
    setPdfLoading(true);
    try {
      const base64 = await consultaGenerateReport(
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
    } finally {
      setPdfLoading(false);
    }
  };

  const handleLogout = async () => {
    await consultaLogout();
    setAuthenticated(false);
    setAuthedSellerId(null);
    setSellerName("");
    setReportData(null);
    setWeeks([]);
    setSelectedWeek(null);
    setPin("");
    setError("");
  };

  // ── Login ──
  if (!authenticated) {
    return (
      <div className="w-full max-w-sm">
        <div className="mb-5">
          <h1 className="text-lg font-semibold tracking-[-0.015em]">Consulta de vendedor</h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Ingresa tus credenciales para ver tu reporte semanal.
          </p>
        </div>

        <Card className="py-5 shadow-[0_24px_64px_-24px_rgb(0_0_0/0.5)]">
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="sellerId">ID de vendedor</Label>
                <Input
                  id="sellerId"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="Ej: 1"
                  value={sellerId}
                  onChange={(e) => setSellerId(e.target.value.replace(/\D/g, ""))}
                  required
                  autoFocus
                  className="h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pin">
                  <KeyRound className="h-3.5 w-3.5" /> PIN
                </Label>
                <Input
                  id="pin"
                  type="password"
                  placeholder="4 dígitos"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  required
                  maxLength={4}
                  inputMode="numeric"
                  className="h-10 text-center text-lg tracking-[0.5em] placeholder:text-sm placeholder:tracking-normal"
                />
              </div>
              {error && (
                <div role="alert" className="rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2">
                  <p className="text-[13px] text-destructive-foreground">{error}</p>
                </div>
              )}
              <Button type="submit" size="lg" className="w-full" disabled={verifying}>
                {verifying ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                {verifying ? "Verificando..." : "Ingresar"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ── Report ──
  const totalCommission = (reportData?.commissionUSD ?? 0) + (reportData?.commissionBCV ?? 0);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 self-start">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-full bg-foreground/[0.08] text-base font-semibold">
            {sellerName.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-lg leading-tight font-semibold tracking-[-0.015em]">{sellerName}</h1>
            <p className="text-xs text-muted-foreground">ID: {authedSellerId}</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-1.5 text-muted-foreground hover:text-foreground">
          <LogOut className="h-4 w-4" /> Salir
        </Button>
      </div>

      {/* Week selector + PDF */}
      <Card className="gap-0 py-0">
        <CardContent className="py-3 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
            <select
              className="h-8 rounded-md border border-input bg-card px-2.5 text-[13px] outline-none transition-[border-color,box-shadow] hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 dark:bg-white/[0.02] font-medium"
              value={selectedWeek?.start.toISOString() ?? ""}
              onChange={(e) => handleWeekChange(e.target.value)}
            >
              <option value="">Seleccionar semana...</option>
              {weeks.map((week) => (
                <option key={week.start.toISOString()} value={week.start.toISOString()}>
                  {week.label}
                </option>
              ))}
            </select>
            {reportLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          </div>
          <Button
            size="sm"
            onClick={handleDownloadPdf}
            disabled={pdfLoading || !reportData || reportData.totalSales === 0}
            className="gap-1.5"
          >
            {pdfLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            {pdfLoading ? "Generando..." : "Descargar PDF"}
          </Button>
        </CardContent>
      </Card>

      {/* Content */}
      {reportLoading ? (
        <div className="flex flex-col items-center py-20 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin mb-3" />
          <p className="text-sm">Cargando reporte...</p>
        </div>
      ) : !reportData || reportData.totalSales === 0 ? (
        <div className="flex flex-col items-center py-20 text-muted-foreground">
          <p className="text-[13px] font-medium text-foreground">Sin ventas esta semana</p>
          <p className="text-xs mt-1">Selecciona otra semana para ver tu reporte.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* KPI */}
          <StatGrid>
            <Stat label="Ventas" value={reportData.totalSales} />
            <Stat label={<><StrandDot strand={12} /> Gratis</>} value={reportData.freeCount} />
            <Stat label={<><StrandDot strand={2} /> Pagadas</>} value={reportData.paidCount} />
            <Stat
              label="Comisiones"
              value={reportData.commissionUSD > 0 ? money(reportData.commissionUSD) : money(reportData.commissionBCV)}
              sub={reportData.commissionUSD > 0 && reportData.commissionBCV > 0 ? `${money(reportData.commissionBCV)} BCV` : reportData.commissionUSD > 0 ? "USD" : "BCV"}
            />
          </StatGrid>

          {/* Bs Conversion */}
          {bcvRate > 0 && reportData.commissionBCV > 0 && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-warning/30 bg-warning/[0.07] px-4 py-3 text-[13px]">
              <div>
                <p className="font-medium">Comisión BCV en bolívares</p>
                <p className="text-xs text-muted-foreground tabular-nums">Tasa BCV: {amount(bcvRate)} Bs/$ · {money(reportData.commissionBCV)} BCV</p>
              </div>
              <p className="ml-auto text-xl font-semibold text-warning-foreground tabular-nums">
                {amount(reportData.commissionBCV * bcvRate)} <span className="text-sm">Bs</span>
              </p>
            </div>
          )}

          {/* Total commission highlight */}
          {totalCommission > 0 && (
            <Card className="flex-row border-primary/25 bg-primary/[0.07] py-0">
              <CardContent className="flex flex-1 items-center justify-between px-4 py-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="size-4 text-info-foreground" />
                  <p className="text-[13px] font-medium">Total comisiones (USD)</p>
                </div>
                <p className="text-xl font-semibold text-info-foreground tabular-nums">{money(totalCommission)}</p>
              </CardContent>
            </Card>
          )}

          {/* Plan & Zone */}
          {(reportData.byPlan.length > 0 || reportData.byZone.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {reportData.byPlan.length > 0 && (
                <Card className="gap-0 py-0">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-1.5 text-[13px]">
                      Por Plan
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Table>
                      <TableBody>
                        {reportData.byPlan.map((p) => (
                          <TableRow key={p.name} className="text-sm">
                            <TableCell className="py-2">{p.name}</TableCell>
                            <TableCell className="py-2 text-right">
                              <Badge variant="secondary">{p.count}</Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}
              {reportData.byZone.length > 0 && (
                <Card className="gap-0 py-0">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-1.5 text-[13px]">
                      Por Zona
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Table>
                      <TableBody>
                        {reportData.byZone.map((z) => (
                          <TableRow key={z.name} className="text-sm">
                            <TableCell className="py-2">{z.name}</TableCell>
                            <TableCell className="py-2 text-right">
                              <Badge variant="secondary">{z.count}</Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Transactions */}
          <Card className="gap-0 py-0">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-1.5 text-[13px]">
                Transacciones
                <Badge variant="outline" className="ml-1">{reportData.transactions.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted text-xs">
                      <TableHead className="py-2">Fecha</TableHead>
                      <TableHead className="py-2">Cliente</TableHead>
                      <TableHead className="py-2">Plan</TableHead>
                      <TableHead className="py-2">Tipo</TableHead>
                      <TableHead className="py-2 text-right">Monto</TableHead>
                      <TableHead className="py-2 text-right">Cobro Inst.</TableHead>
                      <TableHead className="py-2 text-right">Comisión</TableHead>
                      <TableHead className="py-2">Pago</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reportData.transactions.map((tx) => (
                      <TableRow key={tx.id} className="text-xs hover:bg-muted/30 transition-colors">
                        <TableCell className="py-2 whitespace-nowrap">
                          {new Date(tx.transactionDate).toLocaleDateString("es", {
                            month: "short",
                            day: "numeric",
                          })}
                        </TableCell>
                        <TableCell className="py-2 max-w-[160px] truncate">{tx.customerName}</TableCell>
                        <TableCell className="py-2 whitespace-nowrap">{tx.plan}</TableCell>
                        <TableCell className="py-2">
                          <Badge variant={tx.installationType === "FREE" ? "secondary" : "default"} className="text-3xs">
                            {tx.installationType === "FREE" ? "Gratis" : "Pagada"}
                          </Badge>
                        </TableCell>
                        <TableCell className="py-2 text-right font-mono">
                          ${tx.subscriptionAmount.toFixed(2)}
                        </TableCell>
                        <TableCell className="py-2 text-right font-mono">
                          {tx.installationFee != null ? `$${tx.installationFee.toFixed(2)}` : "—"}
                        </TableCell>
                        <TableCell className="py-2 text-right font-semibold">
                          ${tx.sellerCommission.toFixed(2)}
                        </TableCell>
                        <TableCell className="py-2">{tx.paymentMethod}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
