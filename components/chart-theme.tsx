"use client";

import { strandVar } from "@/lib/fiber";

/* Shared Recharts styling so every chart reads from the theme tokens. */
export const axisProps = {
  stroke: "var(--border)",
  tickLine: false,
  axisLine: false,
  tick: { fill: "var(--muted-foreground)", fontSize: 11 },
} as const;

export const gridProps = {
  stroke: "var(--border)",
  strokeDasharray: "0",
  vertical: false,
} as const;

type TooltipPayload = {
  name?: string | number;
  value?: number | string;
  color?: string;
  payload?: { name?: string; fill?: string };
};

export function ChartTooltip({
  active,
  payload,
  label,
  format = (v) => String(v),
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string | number;
  format?: (v: number | string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-36 rounded-lg border border-border-strong bg-popover px-3 py-2 text-xs shadow-[0_12px_32px_-8px_rgb(0_0_0/0.45)]">
      {label != null && <div className="mb-1.5 font-medium text-popover-foreground">{label}</div>}
      <div className="grid gap-1">
        {payload.map((p, i) => (
          <div key={i} className="flex items-center gap-2">
            <span
              aria-hidden
              className="size-2 rounded-full shadow-[inset_0_0_0_1px_var(--strand-cladding)]"
              style={{ background: p.payload?.fill ?? p.color }}
            />
            <span className="flex-1 text-muted-foreground">{p.name}</span>
            <span className="font-medium tabular-nums text-popover-foreground">
              {p.value != null ? format(p.value) : "-"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export const cursorFill = { fill: "var(--accent)" };

export { strandVar };
