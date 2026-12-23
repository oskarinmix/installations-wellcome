"use client";

import { useState, useEffect, useCallback } from "react";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader, Panel, StatGrid, Stat, SplitBar, InlineBar, Skeleton, EmptyState, Field, NativeSelect } from "@/components/app-ui";
import { StrandLabel } from "@/components/strand";
import { axisProps, ChartTooltip, cursorFill } from "@/components/chart-theme";
import { isTracer, strandFor, strandVar, tracerVar } from "@/lib/fiber";
import { money, count } from "@/lib/format";
import { BarChart3 } from "lucide-react";
import { getDashboardData, getGlobalFilterOptions, getAllAvailableWeeks } from "@/lib/actions";
import { getAvailableWeeks, type WeekRange } from "@/lib/week-utils";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LabelList } from "recharts";

const emptyFilters = { startDate: "", endDate: "", seller: "", zones: [] as string[], currency: "", installationType: "" };

export function DashboardView() {
  const [filters, setFilters] = useState(emptyFilters);
  const [filterOptions, setFilterOptions] = useState<{ sellers: string[]; zones: string[] }>({ sellers: [], zones: [] });
  const [data, setData] = useState<Awaited<ReturnType<typeof getDashboardData>> | null>(null);

  // Week filter
  const [weeks, setWeeks] = useState<WeekRange[]>([]);
  const [selectedWeek, setSelectedWeek] = useState<string>("");

  useEffect(() => {
    getGlobalFilterOptions().then(setFilterOptions);
    getAllAvailableWeeks().then((dates) => {
      const available = getAvailableWeeks(dates.map((d) => new Date(d)));
      setWeeks(available);
    });
  }, []);

  const loadData = useCallback(async () => {
    let startDate = filters.startDate || undefined;
    let endDate = filters.endDate || undefined;
    if (selectedWeek) {
      const week = weeks.find((w) => w.start.toISOString() === selectedWeek);
      if (week) {
        startDate = week.start.toISOString();
        endDate = week.end.toISOString();
      }
    }

    return getDashboardData({
      startDate,
      endDate,
      seller: filters.seller || undefined,
      zones: filters.zones.length > 0 ? filters.zones : undefined,
      currency: (filters.currency || undefined) as "USD" | "BCV" | undefined,
      installationType: (filters.installationType || undefined) as "FREE" | "PAID" | undefined,
    });
  }, [filters, selectedWeek, weeks]);

  useEffect(() => {
    let cancelled = false;
    loadData().then((res) => {
      if (!cancelled) setData(res);
    });
    return () => {
      cancelled = true;
    };
  }, [loadData]);

  const sellersByCount = data ? [...data.salesBySeller].sort((a, b) => b.count - a.count) : [];
  const zonesByCount = data ? [...data.salesByZone].sort((a, b) => b.count - a.count) : [];
  const zoneMax = zonesByCount[0]?.count ?? 0;
  const planMax = data?.salesByPlan?.reduce((m, p) => Math.max(m, p.count), 0) ?? 0;
  const sellerUniverse = filterOptions.sellers;
  const zoneUniverse = filterOptions.zones;

  return (
    <div className="space-y-5">
      <PageHeader title="Panel" description="Ventas, ingresos y comisiones del período filtrado." />

      <FilterBar
        sellers={filterOptions.sellers}
        zones={filterOptions.zones}
        filters={filters}
        onChange={(key, value) => {
          setFilters((f) => ({ ...f, [key]: value }));
          if (key === "startDate" || key === "endDate") setSelectedWeek("");
        }}
        onClear={() => { setFilters({ ...emptyFilters, zones: [] }); setSelectedWeek(""); }}
        disableDates={!!selectedWeek}
        leading={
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
        }
      />

      {!data ? (
        <div className="space-y-4" aria-busy="true" aria-label="Cargando datos del panel">
          <Skeleton className="h-[86px] w-full rounded-lg" />
          <div className="grid gap-4 lg:grid-cols-3">
            <Skeleton className="h-80 lg:col-span-2" />
            <Skeleton className="h-80" />
          </div>
        </div>
      ) : data.totalSales === 0 ? (
        <Panel>
          <EmptyState
            icon={<BarChart3 />}
            title="No hay ventas para estos filtros"
            description="Cambia la semana, el rango de fechas o limpia los filtros para ver resultados."
          />
        </Panel>
      ) : (
        <>
          <StatGrid className="lg:grid-cols-5">
            <Stat
              label="Ventas"
              value={count(data.totalSales)}
              sub={`${count(data.freeCount)} gratis · ${count(data.paidCount)} pagadas`}
            />
            <Stat label="Ingresos USD" value={money(data.totalRevenueUSD)} />
            <Stat label="Ingresos BCV" value={money(data.totalRevenueBCV)} />
            <Stat
              label="Comisión vendedores"
              value={money(data.totalSellerCommissionUSD)}
              sub={`${money(data.totalSellerCommissionBCV)} BCV`}
            />
            <Stat
              label="Comisión instalador"
              value={money(data.totalInstallerCommissionUSD)}
              sub={`${money(data.totalInstallerCommissionBCV)} BCV`}
              className="col-span-2 md:col-span-1"
            />
          </StatGrid>

          <div className="grid gap-4 lg:grid-cols-3">
            <Panel
              title="Ventas por vendedor"
              description={`${sellersByCount.length} vendedores`}
              className="flex flex-col lg:col-span-2"
              bodyClassName="relative min-h-[300px] flex-1 p-0"
            >
              {/* Fixed-height viewport: the row takes the height of the right column and the list scrolls inside. */}
              <div className="absolute inset-0 overflow-y-auto overscroll-contain px-4 py-3">
              <ResponsiveContainer width="100%" height={Math.max(200, sellersByCount.length * 28)}>
                <BarChart data={sellersByCount} layout="vertical" margin={{ left: 0, right: 36, top: 0, bottom: 0 }} barCategoryGap={6}>
                  <XAxis type="number" hide allowDecimals={false} />
                  <YAxis dataKey="name" type="category" {...axisProps} width={130} tick={{ ...axisProps.tick, fill: "var(--foreground)", fontSize: 12 }} />
                  <Tooltip cursor={cursorFill} content={<ChartTooltip />} />
                  <defs>
                    {Array.from({ length: 12 }, (_, i) => i + 13).map((n) => (
                      <pattern key={n} id={`tracer-${n}`} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                        <rect width="9" height="9" fill={strandVar(n)} />
                        <rect width="3" height="9" fill={tracerVar(n)} />
                      </pattern>
                    ))}
                  </defs>
                  <Bar dataKey="count" name="Ventas" radius={[0, 4, 4, 0]} maxBarSize={18}>
                    <LabelList dataKey="count" position="right" className="tabular-nums" fill="var(--muted-foreground)" fontSize={11} />
                    {sellersByCount.map((s) => {
                      const n = strandFor(s.name, sellerUniverse);
                      return <Cell key={s.name} fill={isTracer(n) ? `url(#tracer-${n})` : strandVar(n)} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              </div>
            </Panel>

            <div className="flex flex-col gap-4">
              <Panel title="Ingresos por moneda">
                <SplitBar
                  format={money}
                  items={data.revenueByCurrency.map((c) => ({ name: c.name, value: c.value, strand: c.name === "BCV" ? 3 : 1 }))}
                />
              </Panel>
              <Panel title="Gratis vs pagadas">
                <SplitBar
                  format={count}
                  items={data.installationDistribution.map((d) => ({
                    name: d.name === "FREE" ? "Gratis" : "Pagadas",
                    value: d.value,
                    strand: d.name === "FREE" ? 12 : 2,
                  }))}
                />
              </Panel>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Ventas por zona" description={`${count(zonesByCount.length)} zonas con ventas`} bodyClassName="p-0">
              <ul className="divide-y">
                {zonesByCount.map((z) => (
                  <li key={z.name} className="grid grid-cols-[minmax(0,10rem)_1fr_3rem] items-center gap-4 px-4 py-2 text-[13px]">
                    <StrandLabel name={z.name} universe={zoneUniverse} />
                    <InlineBar value={z.count} max={zoneMax} strand={strandFor(z.name, zoneUniverse)} />
                    <span className="text-right font-medium tabular-nums">{count(z.count)}</span>
                  </li>
                ))}
              </ul>
            </Panel>

            {data.salesByPlan && data.salesByPlan.length > 0 && (
              <Panel title="Ventas por plan" bodyClassName="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-[13px] tabular-nums">
                    <thead>
                      <tr className="border-b text-left text-xs text-muted-foreground">
                        <th className="h-8 px-4 font-medium">Plan</th>
                        <th className="h-8 w-[30%] px-2 font-medium"><span className="sr-only">Proporción</span></th>
                        <th className="h-8 px-2 text-right font-medium">Ventas</th>
                        <th className="h-8 px-2 text-right font-medium">Ingresos</th>
                        <th className="h-8 px-4 text-right font-medium">Precio esperado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {data.salesByPlan.map((plan) => (
                        <tr key={plan.name} className="transition-colors hover:bg-accent/60">
                          <td className="h-9 px-4 font-medium">{plan.name}</td>
                          <td className="px-2"><InlineBar value={plan.count} max={planMax} strand={1} /></td>
                          <td className="px-2 text-right">{count(plan.count)}</td>
                          <td className="px-2 text-right">{money(plan.revenue)}</td>
                          <td className="px-4 text-right">
                            {plan.expectedPrice != null ? money(plan.expectedPrice) : <span className="text-muted-foreground">-</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
