"use client";

import { PageHeader, StatGrid, EmptyState } from "@/components/app-ui";
import { money } from "@/lib/format";
import { useState, useEffect, useCallback } from "react";
import { UploadSelector } from "@/components/upload-selector";
import { FilterBar } from "@/components/filter-bar";
import { KpiCard } from "@/components/kpi-card";
import { getUploads, getInstallerReport, getFilterOptions } from "@/lib/actions";

const emptyFilters = { startDate: "", endDate: "", seller: "", zones: [] as string[], currency: "", installationType: "" };

interface Upload {
  id: number;
  fileName: string;
  uploadedAt: Date;
  _count: { sales: number };
}

export function InstallersView() {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [selectedUpload, setSelectedUpload] = useState("");
  const [filters, setFilters] = useState(emptyFilters);
  const [filterOptions, setFilterOptions] = useState<{ sellers: string[]; zones: string[] }>({ sellers: [], zones: [] });
  const [data, setData] = useState<Awaited<ReturnType<typeof getInstallerReport>> | null>(null);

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
    if (!selectedUpload) return null;
    return getInstallerReport({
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
      if (!cancelled && res) setData(res);
    });
    return () => {
      cancelled = true;
    };
  }, [loadData]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reporte del instalador"
        description="Comisiones de la cuenta global de instalación."
        actions={<UploadSelector uploads={uploads} selectedId={selectedUpload} onSelect={setSelectedUpload} />}
      />

      <FilterBar
        sellers={filterOptions.sellers}
        zones={filterOptions.zones}
        filters={filters}
        onChange={(key, value) => setFilters((f) => ({ ...f, [key]: value }))}
        onClear={() => setFilters(emptyFilters)}
      />

      {!data ? (
        <div className="rounded-lg border bg-card">
          <EmptyState title="Selecciona una carga" description="Elige un archivo cargado para ver el reporte del instalador." />
        </div>
      ) : (
        <StatGrid className="lg:grid-cols-5">
          <KpiCard title="Instalaciones totales" value={data.totalInstallations} />
          <KpiCard title="Gratis" value={data.freeInstallations} />
          <KpiCard title="Pagadas" value={data.paidInstallations} />
          <KpiCard title="Comisión instalador USD" value={money(data.commissionUSD)} />
          <KpiCard title="Comisión instalador BCV" value={money(data.commissionBCV)} />
        </StatGrid>
      )}
    </div>
  );
}
