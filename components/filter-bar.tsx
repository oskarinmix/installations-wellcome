"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MultiSelect } from "@/components/ui/multi-select";
import { Field } from "@/components/app-ui";
import { StrandDot } from "@/components/strand";
import { RotateCcw } from "lucide-react";

interface FilterBarProps {
  sellers: string[];
  zones: string[];
  filters: {
    startDate: string;
    endDate: string;
    seller: string;
    zones: string[];
    currency: string;
    installationType: string;
  };
  onChange: (key: string, value: string | string[]) => void;
  onClear: () => void;
  disableDates?: boolean;
  /** Controls placed before the standard filters (e.g. a week picker). */
  leading?: React.ReactNode;
}

export function FilterBar({ sellers, zones, filters, onChange, onClear, disableDates, leading }: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-end gap-x-3 gap-y-3 rounded-lg border bg-card px-3 py-3">
      {leading}
      <Field label="Desde">
        <Input
          type="date"
          value={filters.startDate}
          onChange={(e) => onChange("startDate", e.target.value)}
          className="w-full sm:w-[136px]"
          disabled={disableDates}
        />
      </Field>
      <Field label="Hasta">
        <Input
          type="date"
          value={filters.endDate}
          onChange={(e) => onChange("endDate", e.target.value)}
          className="w-full sm:w-[136px]"
          disabled={disableDates}
        />
      </Field>
      <Field label="Vendedor">
        <Select value={filters.seller || "all"} onValueChange={(v) => onChange("seller", v === "all" ? "" : v)}>
          <SelectTrigger className="w-full sm:w-[168px]">
            <SelectValue placeholder="Todos" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {sellers.map((s) => (
              <SelectItem key={s} value={s}>
                <StrandDot name={s} universe={sellers} />
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Zona">
        <MultiSelect options={zones} value={filters.zones} onValueChange={(v) => onChange("zones", v)} />
      </Field>
      <Field label="Moneda">
        <Select value={filters.currency || "all"} onValueChange={(v) => onChange("currency", v === "all" ? "" : v)}>
          <SelectTrigger className="w-full sm:w-[100px]">
            <SelectValue placeholder="Todas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            <SelectItem value="USD">USD</SelectItem>
            <SelectItem value="BCV">BCV</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Field label="Instalación">
        <Select
          value={filters.installationType || "all"}
          onValueChange={(v) => onChange("installationType", v === "all" ? "" : v)}
        >
          <SelectTrigger className="w-full sm:w-[108px]">
            <SelectValue placeholder="Todas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            <SelectItem value="FREE">Gratis</SelectItem>
            <SelectItem value="PAID">Pagada</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Button variant="ghost" size="icon" onClick={onClear} className="ml-auto" aria-label="Limpiar filtros" title="Limpiar filtros">
        <RotateCcw />
      </Button>
    </div>
  );
}
