// Simple fixed-window, in-memory rate limiter.
// Limits: state lives in this server process only. It resets on restart/redeploy and
// is not shared between instances, so with N instances the effective limit is N x max.
// Good enough for a single-instance deployment; use Redis/DB for anything larger.
import "server-only";
import { headers } from "next/headers";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_KEYS = 10_000;

export function rateLimit(key: string, max: number, windowMs: number): { ok: boolean; retryAfterMs: number } {
  const now = Date.now();
  if (buckets.size > MAX_KEYS) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterMs: 0 };
  }
  bucket.count += 1;
  if (bucket.count > max) return { ok: false, retryAfterMs: bucket.resetAt - now };
  return { ok: true, retryAfterMs: 0 };
}

/**
 * Header that the trusted reverse proxy always sets (overwriting any client value),
 * e.g. "x-real-ip" or "cf-connecting-ip". Shared with better-auth's limiter (lib/auth.ts).
 */
export const CLIENT_IP_HEADER = process.env.CLIENT_IP_HEADER?.trim().toLowerCase() || "";

/**
 * Client IP as seen by the trusted reverse proxy. Client-sent headers are never
 * trusted: with CLIENT_IP_HEADER set, only that proxy-overwritten header is read;
 * otherwise the X-Forwarded-For entry TRUSTED_PROXY_HOPS (default 1) from the
 * right, which the nearest trusted proxy appended.
 */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  if (CLIENT_IP_HEADER) {
    return h.get(CLIENT_IP_HEADER)?.split(",")[0]?.trim() || "unknown";
  }
  const hops = Math.max(1, Number(process.env.TRUSTED_PROXY_HOPS) || 1);
  const chain = (h.get("x-forwarded-for") ?? "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  return chain[chain.length - hops] || "unknown";
}
