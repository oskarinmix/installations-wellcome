import "server-only";
import { createHash, timingSafeEqual } from "crypto";

/**
 * OpenSSH-style SHA-256 fingerprint: base64 of SHA-256(raw host key), no padding.
 * Accepts optional "SHA256:" prefix and trailing "=" padding in the allowlist.
 */
export function sha256Fingerprint(hostKey: Buffer): string {
  return createHash("sha256").update(hostKey).digest("base64").replace(/=+$/, "");
}

function normalizeFingerprint(value: string): string {
  let s = value.trim();
  if (s.toUpperCase().startsWith("SHA256:")) s = s.slice(7);
  return s.replace(/=+$/, "");
}

function parseAllowlist(raw: string | undefined): string[] | null {
  if (raw == null) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const items = trimmed
    .split(",")
    .map(normalizeFingerprint)
    .filter((s) => s.length > 0);
  return items.length > 0 ? items : null;
}

function fingerprintsEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

let warnedUnset = false;

/**
 * ssh2 hostVerifier: pin OLT host keys when OLT_HOST_KEY_SHA256 is set.
 * When unset, log a warning once and allow (previous behaviour).
 *
 * TODO: pin host keys per OLT (store the expected fingerprint with each OLT record)
 * instead of a single global allowlist.
 */
export function verifyOltHostKey(hostKey: Buffer): boolean {
  const allowlist = parseAllowlist(process.env.OLT_HOST_KEY_SHA256);
  if (!allowlist) {
    if (!warnedUnset) {
      warnedUnset = true;
      console.warn(
        "[ssh] OLT_HOST_KEY_SHA256 is unset; accepting OLT host keys without pinning",
      );
    }
    return true;
  }

  const fingerprint = sha256Fingerprint(hostKey);
  const allowed = allowlist.some((entry) => fingerprintsEqual(entry, fingerprint));
  if (!allowed) {
    console.error("[ssh] OLT host key rejected; fingerprint is not in OLT_HOST_KEY_SHA256");
  }
  return allowed;
}
