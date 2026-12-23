"use client";

import { StatGrid, Stat } from "@/components/app-ui";
import { money } from "@/lib/format";

interface BalanceCardsProps {
  usd: number;
  bcv: number;
  activeCurrency: "USD" | "BCV" | null;
  onSelect: (currency: "USD" | "BCV" | null) => void;
}

export function BalanceCards({ usd, bcv, activeCurrency, onSelect }: BalanceCardsProps) {
  function handleClick(currency: "USD" | "BCV") {
    onSelect(activeCurrency === currency ? null : currency);
  }

  return (
    <StatGrid className="md:grid-cols-2">
      <Stat
        label="Saldo USD"
        value={money(usd)}
        tone={usd < 0 ? "negative" : "default"}
        sub={activeCurrency === "USD" ? "Filtrando por USD · clic para quitar" : "Clic para filtrar"}
        active={activeCurrency === "USD"}
        onClick={() => handleClick("USD")}
      />
      <Stat
        label="Saldo BCV (Bs.)"
        value={money(bcv, "Bs. ")}
        tone={bcv < 0 ? "negative" : "default"}
        sub={activeCurrency === "BCV" ? "Filtrando por BCV · clic para quitar" : "Clic para filtrar"}
        active={activeCurrency === "BCV"}
        onClick={() => handleClick("BCV")}
      />
    </StatGrid>
  );
}
