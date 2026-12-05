// shortcut: in-memory per-instance limiter; resets on cold start. Upgrade to a shared store (e.g. Upstash) if abused.
const hits = new Map<string, { count: number; reset: number }>();
const MAX_KEYS = 10_000;
let lastSweep = 0;

export function rateLimited(key: string, limit = 20, windowMs = 60_000, now = Date.now()): boolean {
  if (hits.size > MAX_KEYS) {
    // Sweep expired entries at most once per window, then hard-cap by evicting oldest (Map keeps insertion order).
    if (now - lastSweep > windowMs) {
      lastSweep = now;
      for (const [k, h] of hits) if (h.reset < now) hits.delete(k);
    }
    for (const k of hits.keys()) {
      if (hits.size <= MAX_KEYS) break;
      hits.delete(k);
    }
  }
  const h = hits.get(key);
  if (!h || h.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    return false;
  }
  h.count++;
  return h.count > limit;
}

// Vercel sets x-real-ip itself (client cannot spoof it); x-forwarded-for's right-most hop is the one the proxy added.
export const clientKey = (req: Request) =>
  req.headers.get("x-real-ip")?.trim() ||
  req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
  "local";
