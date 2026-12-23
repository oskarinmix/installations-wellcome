"use client";

import { useEffect, useState } from "react";
import { getGlobalFilterOptions } from "@/lib/actions";

type Universe = { sellers: string[]; zones: string[] };

let cached: Universe | null = null;
let pending: Promise<Universe> | null = null;

/**
 * The full seller and zone lists every screen colours against, so one seller
 * or zone keeps the same strand everywhere. Fetched once per session.
 */
export function useStrandUniverse(): Universe {
  const [universe, setUniverse] = useState<Universe>(cached ?? { sellers: [], zones: [] });

  useEffect(() => {
    if (cached) return;
    pending ??= getGlobalFilterOptions().then((u) => (cached = u));
    let alive = true;
    pending.then((u) => alive && setUniverse(u)).catch(() => {
      pending = null;
    });
    return () => {
      alive = false;
    };
  }, []);

  return universe;
}
