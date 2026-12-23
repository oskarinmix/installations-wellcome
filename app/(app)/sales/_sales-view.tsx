"use client";

import { PageHeader, EmptyState } from "@/components/app-ui";
import { StrandLabel } from "@/components/strand";
import { money } from "@/lib/format";
import { useState, useEffect, useCallback } from "react";
import { UploadSelector } from "@/components/upload-selector";
import { FilterBar } from "@/components/filter-bar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { getUploads, getSales, getFilterOptions } from "@/lib/actions";

const emptyFilters = { startDate: "", endDate: "", seller: "", zones: [] as string[], currency: "", installationType: "" };

interface Upload {
  id: number;
  fileName: string;
  uploadedAt: Date;
  _count: { sales: number };
}

type Sale = Awaited<ReturnType<typeof getSales>>[number];

export function SalesView() {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [selectedUpload, setSelectedUpload] = useState("");
  const [filters, setFilters] = useState(emptyFilters);
  const [filterOptions, setFilterOptions] = useState<{ sellers: string[]; zones: string[] }>({ sellers: [], zones: [] });
  const [sales, setSales] = useState<Sale[]>([]);

  useEffect(() => {
    getUploads().then((u) => {
      setUploads(u);
      if (u.length > 0) setSelectedUpload(String(u[0].id));
    });
  }, []);

  useEffect(() => {
    if (selectedUpload) getFilterOptions(Number(selectedUpload)).then(setFilterOptions);
  }, [selectedUpload]);

  const loadData = useCallback(async () => {
    if (!selectedUpload) return [];
    return getSales({
      uploadId: Number(selectedUpload),
      startDate: filters.startDate || undefined,
      endDate: filters.endDate || undefined,
      seller: filters.seller || undefined,
      zones: filters.zones.length > 0 ? filters.zones : undefined,
      currency: (filters.currency || undefined) as "USD" | "BCV" | undefined,
      installationType: (filters.installationType || undefined) as "FREE" | "PAID" | undefined,
    });
  }, [selectedUpload, filters]);

  useEffect(() => {
    let cancelled = false;
    loadData().then((res) => {
      if (!cancelled) setSales(res);
    });
    return () => {
      cancelled = true;
    };
  }, [loadData]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Detalle de ventas"
        description={`${sales.length} registros`}
        actions={<UploadSelector uploads={uploads} selectedId={selectedUpload} onSelect={setSelectedUpload} />}
      />

      <FilterBar
        sellers={filterOptions.sellers}
        zones={filterOptions.zones}
        filters={filters}
        onChange={(key, value) => setFilters((f) => ({ ...f, [key]: value }))}
        onClear={() => setFilters(emptyFilters)}
      />

      <div className="overflow-hidden rounded-lg border bg-card">
          {sales.length === 0 ? (
            <EmptyState title="No hay ventas" description="Elige otra carga o limpia los filtros." />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted">
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Vendedor</TableHead>
                    <TableHead>Zona</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead className="text-right">Precio plan</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Moneda</TableHead>
                    <TableHead className="text-right">Monto</TableHead>
                    <TableHead>Pago</TableHead>
                    <TableHead>Referencia</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sales.map((sale) => (
                    <TableRow key={sale.id}>
                      <TableCell className="text-muted-foreground">
                        {new Date(sale.transactionDate).toLocaleDateString("es", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </TableCell>
                      <TableCell className="font-medium">{sale.customerName}</TableCell>
                      <TableCell><StrandLabel name={sale.sellerName} universe={filterOptions.sellers} /></TableCell>
                      <TableCell><StrandLabel name={sale.zone} universe={filterOptions.zones} /></TableCell>
                      <TableCell>{sale.plan}</TableCell>
                      <TableCell className="text-right">
                        {sale.expectedPrice != null ? money(sale.expectedPrice) : <span className="text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell>
                        <Badge variant={sale.installationType === "FREE" ? "secondary" : "default"}>
                          {sale.installationType === "FREE" ? "Gratis" : "Pagada"}
                        </Badge>
                      </TableCell>
                      <TableCell>{sale.currency}</TableCell>
                      <TableCell className="text-right font-medium">{money(sale.subscriptionAmount)}</TableCell>
                      <TableCell>{sale.paymentMethod}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{sale.referenceCode || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
      </div>
    </div>
  );
}
