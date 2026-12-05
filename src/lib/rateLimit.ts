import { isIPv6 } from "node:net";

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

/** First 64 bits of an IPv6 address, after expanding "::"; IPv4-mapped addresses become plain IPv4. */
export function ipv6Prefix(ip: string): string {
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) return mapped[1];
  const [head, tail = ""] = ip.toLowerCase().split("::");
  const h = head ? head.split(":") : [];
  const t = ip.includes("::") && tail ? tail.split(":") : [];
  const groups = ip.includes("::") ? [...h, ...Array(8 - h.length - t.length).fill("0"), ...t] : h;
  return groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":");
}

// Vercel sets x-real-ip itself (client cannot spoof it); x-forwarded-for's right-most hop is the one the proxy added.
// IPv6 is keyed by /64 so one host cannot mint thousands of keys.
export const clientKey = (req: Request) => {
  const ip =
    req.headers.get("x-real-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
  return isIPv6(ip) ? ipv6Prefix(ip) : ip;
};
