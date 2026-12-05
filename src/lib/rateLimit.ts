// shortcut: in-memory per-instance limiter; resets on cold start. Upgrade to a shared store (e.g. Upstash) if abused.
const hits = new Map<string, { count: number; reset: number }>();
const MAX_KEYS = 10_000;
let lastSweep = 0;

export function rateLimited(key: string, limit = 20, windowMs = 60_000, now = Date.now()): boolean {
  const h = hits.get(key);
  if (h && h.reset >= now) {
    h.count++;
    return h.count > limit;
  }
  if (hits.size >= MAX_KEYS && now - lastSweep > 1_000) {
    lastSweep = now; // amortised: at most one sweep per second
    for (const [k, e] of hits) if (e.reset < now) hits.delete(k);
  }
  // Table full of live entries: fail closed for new keys rather than evicting live ones.
  if (!h && hits.size >= MAX_KEYS) return true;
  hits.set(key, { count: 1, reset: now + windowMs });
  return false;
}

// Vercel sets x-real-ip itself (client cannot spoof it); x-forwarded-for's right-most hop is the one the proxy added.
// IPv6 is keyed by /64 so one host cannot mint thousands of keys.
export const clientKey = (req: Request) => {
  const ip =
    req.headers.get("x-real-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
  return ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
};
