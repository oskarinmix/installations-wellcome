"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ComisionField, parseComision } from "@/components/caja/comision-field";
import { createCajaOperacion } from "@/lib/actions/caja";
import { Plus } from "lucide-react";

interface NuevaOperacionDialogProps {
  isAdmin: boolean;
  onSuccess: () => void;
}

export function NuevaOperacionDialog({ isAdmin, onSuccess }: NuevaOperacionDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [type, setType] = useState<"DEPOSITO" | "RETIRO">("DEPOSITO");
  const [currency, setCurrency] = useState<"USD" | "BCV">("USD");
  const [amount, setAmount] = useState("");
  const [commission, setCommission] = useState("");
  const [description, setDescription] = useState("");
  const [cedula, setCedula] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = parseFloat(amount);
    if (isNaN(parsed) || parsed <= 0) {
      setError("Monto inválido");
      return;
    }
    const fee = type === "DEPOSITO" ? parseComision(commission, parsed) : ({ ok: true, value: 0 } as const);
    if (!fee.ok) {
      setError(fee.error);
      return;
    }
    setLoading(true);
    const result = await createCajaOperacion({
      type,
      currency,
      amount: parsed,
      commission: fee.value,
      description,
      cedula: cedula || undefined,
    });
    setLoading(false);
    if (!result.success) {
      setError(result.error ?? "Error desconocido");
      return;
    }
    setOpen(false);
    setAmount("");
    setCommission("");
    setDescription("");
    setCedula("");
    setType("DEPOSITO");
    setCurrency("USD");
    onSuccess();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus />
          Nueva operación
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nueva operación de caja</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label>Tipo</Label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setType("DEPOSITO")}
                className={`flex h-8 flex-1 cursor-pointer items-center justify-center rounded-md border px-3 text-[13px] font-medium transition-colors ${
                  type === "DEPOSITO"
                    ? "bg-success/12 border-success text-success-foreground"
                    : "border-input text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                Depósito
              </button>
              <button
                type="button"
                onClick={() => setType("RETIRO")}
                className={`flex h-8 flex-1 cursor-pointer items-center justify-center rounded-md border px-3 text-[13px] font-medium transition-colors ${
                  type === "RETIRO"
                    ? "bg-destructive/12 border-destructive text-destructive-foreground"
                    : "border-input text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                Retiro
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Moneda</Label>
            <div className="flex gap-2">
              {(["USD", "BCV"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`flex h-8 flex-1 cursor-pointer items-center justify-center rounded-md border px-3 text-[13px] font-medium transition-colors ${
                    currency === c
                      ? "bg-primary/12 border-primary text-info-foreground"
                      : "border-input text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  {c === "USD" ? "USD ($)" : "BCV (Bs.)"}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="amount">Monto</Label>
            <input
              id="amount"
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              required
              className="w-full h-8 rounded-md border border-input bg-card px-2.5 text-[13px] outline-none transition-[border-color,box-shadow] hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 dark:bg-white/[0.02]"
            />
          </div>

          {type === "DEPOSITO" && (
            <ComisionField id="amount-commission" value={commission} onChange={setCommission} amount={amount} currency={currency} />
          )}

          <div className="space-y-1.5">
            <Label htmlFor="cedula">Cédula del cliente (opcional)</Label>
            <input
              id="cedula"
              type="text"
              value={cedula}
              onChange={(e) => setCedula(e.target.value)}
              placeholder="Ej. 12345678"
              className="w-full h-8 rounded-md border border-input bg-card px-2.5 text-[13px] outline-none transition-[border-color,box-shadow] hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 dark:bg-white/[0.02]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Descripción</Label>
            <input
              id="description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descripción de la operación"
              required
              className="w-full h-8 rounded-md border border-input bg-card px-2.5 text-[13px] outline-none transition-[border-color,box-shadow] hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 dark:bg-white/[0.02]"
            />
          </div>

          {error && (
            <p role="alert" className="text-[13px] text-destructive-foreground">{error}</p>
          )}

          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Guardando..." : "Registrar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
