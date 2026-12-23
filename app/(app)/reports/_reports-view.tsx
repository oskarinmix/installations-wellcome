"use client";

import { PageHeader, Field, NativeSelect, Skeleton, EmptyState, InlineBar } from "@/components/app-ui";
import { StrandDot } from "@/components/strand";
import { strandFor } from "@/lib/fiber";
import { useStrandUniverse } from "@/components/use-strand-universe";
import { useState, useEffect, useCallback } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  getAllAvailableWeeks,
  getSellersSummaryForWeek,
  generateSellerReport,
  generateAllSellerReports,
} from "@/lib/actions";
import { getAvailableWeeks, getLastCompleteWeek, type WeekRange } from "@/lib/week-utils";
import { FileText, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";

type SellerSummary = { id: number; name: string; salesCount: number };

export function ReportsView() {
  const [weeks, setWeeks] = useState<WeekRange[]>([]);
  const universe = useStrandUniverse();
  const [selectedWeek, setSelectedWeek] = useState<WeekRange | null>(null);
  const [sellers, setSellers] = useState<SellerSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [zipLoading, setZipLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState<number | null>(null);

  useEffect(() => {
    getAllAvailableWeeks().then((dates) => {
      const available = getAvailableWeeks(dates.map((d) => new Date(d)));
      setWeeks(available);
      setSelectedWeek(getLastCompleteWeek(available));
    });
  }, []);

  const loadSellers = useCallback(async () => {
    if (!selectedWeek) return;
    setLoading(true);
    const data = await getSellersSummaryForWeek(
      selectedWeek.start.toISOString(),
      selectedWeek.end.toISOString()
    );
    setSellers(data);
    setLoading(false);
  }, [selectedWeek]);

  useEffect(() => {
    loadSellers();
  }, [loadSellers]);

  const handleDownloadOne = async (seller: SellerSummary) => {
    if (!selectedWeek) return;
    setPdfLoading(seller.id);
    try {
      const base64 = await generateSellerReport(
        seller.id,
        selectedWeek.start.toISOString(),
        selectedWeek.end.toISOString(),
        selectedWeek.label
      );
      downloadFile(
        base64,
        "application/pdf",
        `${seller.name.replace(/[^a-zA-Z0-9_-]/g, "_")}_${selectedWeek.label.replace(/\s/g, "_")}.pdf`
      );
      toast.success(`Reporte de ${seller.name} descargado`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al generar reporte");
    } finally {
      setPdfLoading(null);
    }
  };

  const handleDownloadAll = async () => {
    if (!selectedWeek) return;
    setZipLoading(true);
    try {
      const base64 = await generateAllSellerReports(
        selectedWeek.start.toISOString(),
        selectedWeek.end.toISOString(),
        selectedWeek.label
      );
      downloadFile(
        base64,
        "application/pdf",
        `All_Sellers_${selectedWeek.label.replace(/\s/g, "_")}.pdf`
      );
      toast.success("Reportes descargados correctamente");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al generar reportes");
    } finally {
      setZipLoading(false);
    }
  };

  const sellerUniverse = universe.sellers.length ? universe.sellers : sellers.map((s) => s.name);
  const salesMax = sellers.reduce((m, s) => Math.max(m, s.salesCount), 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reportes"
        description="Reportes semanales de comisión por vendedor, en PDF."
        actions={
          <Button onClick={handleDownloadAll} disabled={zipLoading || sellers.length === 0 || !selectedWeek}>
            {zipLoading ? <Loader2 className="animate-spin" /> : <Download />}
            {zipLoading ? "Generando..." : "Descargar todos (PDF)"}
          </Button>
        }
      />

      <div className="flex flex-wrap items-end gap-3 rounded-lg border bg-card px-3 py-3">
        <Field label="Semana">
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
        {!loading && sellers.length > 0 && (
          <p className="pb-1.5 text-xs text-muted-foreground">
            {sellers.length} vendedor{sellers.length !== 1 ? "es" : ""} con ventas
          </p>
        )}
      </div>

      <div className="overflow-hidden rounded-lg border bg-card">
        {loading ? (
          <div className="space-y-2 p-4" aria-busy="true">
            {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-7 w-full" />)}
          </div>
        ) : sellers.length === 0 ? (
          <EmptyState
            icon={<FileText />}
            title={selectedWeek ? "Nadie vendió esta semana" : "Elige una semana"}
            description={selectedWeek ? "Prueba con otra semana." : "Los vendedores con ventas en esa semana aparecerán aquí."}
          />
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Vendedor</TableHead>
                <TableHead className="text-right">Ventas</TableHead>
                <TableHead className="hidden w-[30%] md:table-cell"><span className="sr-only">Proporción</span></TableHead>
                <TableHead className="w-28 text-right"><span className="sr-only">Reporte</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sellers.map((seller) => {
                const strand = strandFor(seller.name, sellerUniverse);
                return (
                  <TableRow key={seller.id}>
                    <TableCell className="font-medium">
                      <span className="inline-flex items-center gap-2"><StrandDot strand={strand} />{seller.name}</span>
                    </TableCell>
                    <TableCell className="text-right font-semibold">{seller.salesCount}</TableCell>
                    <TableCell className="hidden md:table-cell"><InlineBar value={seller.salesCount} max={salesMax} strand={strand} /></TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pdfLoading === seller.id}
                        onClick={() => handleDownloadOne(seller)}
                        aria-label={`Descargar PDF de ${seller.name}`}
                      >
                        {pdfLoading === seller.id ? <Loader2 className="animate-spin" /> : <Download />}
                        PDF
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}

function downloadFile(base64: string, mimeType: string, fileName: string) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const blob = new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}
