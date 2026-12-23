"use client";

import { useState, useEffect, useCallback } from "react";
import { BalanceCards } from "@/components/caja/balance-cards";
import { OperacionesTable } from "@/components/caja/operaciones-table";
import { NuevaOperacionDialog } from "@/components/caja/nueva-operacion-dialog";
import { PromesaPagoDialog } from "@/components/caja/promesa-pago-dialog";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app-ui";
import { getCajaBalance, getCajaOperaciones } from "@/lib/actions/caja";
import type { CajaOperacionRow, CajaFilters } from "@/lib/actions/caja";
import { getCurrentUserRole } from "@/lib/actions";
import { toast } from "sonner";

function loadError(what: string) {
  return (e: unknown) => {
    console.error(`[caja] ${what}`, e);
    toast.error(`No se pudo cargar ${what}. Recarga la página; si sigue, revisa los logs del servidor.`);
  };
}

export function CajaView() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isCashier, setIsCashier] = useState(false);
  const [balance, setBalance] = useState({ usd: 0, bcv: 0 });
  const [rows, setRows] = useState<CajaOperacionRow[]>([]);
  const [filters, setFilters] = useState<CajaFilters>({});
  const [promesaOpen, setPromesaOpen] = useState(false);

  useEffect(() => {
    getCurrentUserRole().then((res) => {
      const role = res?.role;
      if (role === "admin") setIsAdmin(true);
      if (role === "cashier") setIsCashier(true);
    });
  }, []);

  const loadBalance = useCallback(async () => {
    try {
      setBalance(await getCajaBalance());
    } catch (e) {
      loadError("el saldo")(e);
    }
  }, []);

  const loadRows = useCallback(async () => {
    try {
      setRows(await getCajaOperaciones(filters));
    } catch (e) {
      loadError("las operaciones")(e);
    }
  }, [filters]);

  useEffect(() => {
    let cancelled = false;
    getCajaBalance()
      .then((b) => {
        if (!cancelled) setBalance(b);
      })
      .catch(loadError("el saldo"));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    getCajaOperaciones(filters)
      .then((data) => {
        if (!cancelled) setRows(data);
      })
      .catch(loadError("las operaciones"));
    return () => {
      cancelled = true;
    };
  }, [filters]);

  function handleCardSelect(currency: "USD" | "BCV" | null) {
    setFilters((f) => ({ ...f, currency: currency ?? undefined }));
  }

  function handleRefresh() {
    loadBalance();
    loadRows();
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Caja"
        description="Movimientos de efectivo en USD y BCV."
        actions={
          <>
            {(isAdmin || isCashier) && (
              <Button type="button" variant="outline" onClick={() => setPromesaOpen(true)}>
                Promesa de pago
              </Button>
            )}
            <NuevaOperacionDialog isAdmin={isAdmin} onSuccess={handleRefresh} />
          </>
        }
      />

      <PromesaPagoDialog open={promesaOpen} onClose={() => setPromesaOpen(false)} />

      <BalanceCards
        usd={balance.usd}
        bcv={balance.bcv}
        activeCurrency={filters.currency ?? null}
        onSelect={handleCardSelect}
      />

      <OperacionesTable
        rows={rows}
        filters={filters}
        isAdmin={isAdmin}
        canValidarPago={isAdmin || isCashier}
        onFiltersChange={setFilters}
        onRefresh={handleRefresh}
      />
    </div>
  );
}
