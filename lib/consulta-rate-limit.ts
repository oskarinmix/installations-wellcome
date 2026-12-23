// Failure-only limiter for the public seller PIN login.
// lib/rate-limit.ts counts every call, including successes, so it cannot express
// "max 5 failures". State is in-process only (same limits as rate-limit.ts).
import "server-only";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_KEYS = 10_000;

export const CONSULTA_MAX_FAILURES = 5;
export const CONSULTA_WINDOW_MS = 15 * 60 * 1000;

function prune(now: number) {
  if (buckets.size > MAX_KEYS) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
}

export function isConsultaRateLimited(key: string, max: number = CONSULTA_MAX_FAILURES): boolean {
  const now = Date.now();
  prune(now);
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) return false;
  return bucket.count >= max;
}

/** Gives back an attempt reserved with recordConsultaFailure (used after a successful login). */
export function releaseConsultaAttempt(key: string): void {
  const bucket = buckets.get(key);
  if (bucket && bucket.count > 0) bucket.count -= 1;
}

export function recordConsultaFailure(key: string): void {
  const now = Date.now();
  prune(now);
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + CONSULTA_WINDOW_MS });
    return;
  }
  bucket.count += 1;
}
