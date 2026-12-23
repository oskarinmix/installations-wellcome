"use client";

import { Label } from "@/components/ui/label";
import { amount as fmt } from "@/lib/format";

const inputClass =
  "w-full h-8 rounded-md border border-input bg-card px-2.5 text-[13px] tabular-nums outline-none transition-[border-color,box-shadow] hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 dark:bg-white/[0.02]";

/**
 * Commission / discount taken off a deposit. The plan amount stays as entered;
 * the cash actually received is amount − commission.
 */
export function ComisionField({
  id,
  value,
  onChange,
  amount,
  currency,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  amount: string;
  currency: "USD" | "BCV";
}) {
  const gross = parseFloat(amount);
  const fee = parseFloat(value);
  const net = !isNaN(gross) ? gross - (isNaN(fee) ? 0 : fee) : NaN;
  const prefix = currency === "USD" ? "$" : "Bs. ";

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>Comisión / descuento (opcional)</Label>
      <input
        id={id}
        type="number"
        min="0"
        step="0.01"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0.00"
        className={inputClass}
      />
      <p className="text-xs text-muted-foreground tabular-nums">
        {isNaN(net) ? (
          "Se resta del monto. Ej.: monto 25 con comisión 3 = recibido 22."
        ) : (
          <>
            Recibido: <span className="font-medium text-foreground">{prefix}{fmt(Math.max(net, 0))}</span>
            {!isNaN(fee) && fee > 0 && <> ({prefix}{fmt(gross)} − {prefix}{fmt(fee)} de comisión)</>}
          </>
        )}
      </p>
    </div>
  );
}

/** Parses the commission input: empty → 0, otherwise a non-negative number below the amount. */
export function parseComision(value: string, amount: number): { ok: true; value: number } | { ok: false; error: string } {
  if (!value.trim()) return { ok: true, value: 0 };
  const fee = parseFloat(value);
  if (isNaN(fee) || fee < 0) return { ok: false, error: "Comisión inválida" };
  if (fee >= amount) return { ok: false, error: "La comisión debe ser menor que el monto" };
  return { ok: true, value: Math.round(fee * 100) / 100 };
}
