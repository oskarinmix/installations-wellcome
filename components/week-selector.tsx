"use client";

import { useState } from "react";
import { getWeekRange, type WeekRange } from "@/lib/week-utils";
import { format } from "date-fns";
import { Field, NativeSelect } from "@/components/app-ui";
import { Input } from "@/components/ui/input";

interface WeekSelectorProps {
  weeks: WeekRange[];
  selectedWeek: WeekRange | null;
  onSelect: (week: WeekRange) => void;
}

export function WeekSelector({ weeks, selectedWeek, onSelect }: WeekSelectorProps) {
  const [dateValue, setDateValue] = useState("");

  const handleDropdownChange = (value: string) => {
    const week = weeks.find((w) => w.start.toISOString() === value);
    if (week) {
      onSelect(week);
      setDateValue(format(week.start, "yyyy-MM-dd"));
    }
  };

  const handleDateChange = (value: string) => {
    setDateValue(value);
    if (!value) return;
    const date = new Date(value + "T00:00:00");
    if (isNaN(date.getTime())) return;
    const snapped = getWeekRange(date);
    onSelect(snapped);
  };

  return (
    <div className="flex flex-wrap items-end gap-3">
      <Field label="Semana">
        <NativeSelect
          className="w-full sm:w-[210px]"
          value={selectedWeek?.start.toISOString() ?? ""}
          onChange={(e) => handleDropdownChange(e.target.value)}
        >
          <option value="">Todas las semanas</option>
          {weeks.map((week) => (
            <option key={week.start.toISOString()} value={week.start.toISOString()}>
              {week.label}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label="O elige una fecha (ajusta a sáb–vie)">
        <Input type="date" className="w-[160px]" value={dateValue} onChange={(e) => handleDateChange(e.target.value)} />
      </Field>
    </div>
  );
}
