// shortcut: in-memory per-instance limiter; resets on cold start. Upgrade to a shared store (e.g. Upstash) if abused.
const hits = new Map<string, { count: number; reset: number }>();

export function rateLimited(key: string, limit = 20, windowMs = 60_000, now = Date.now()): boolean {
  const h = hits.get(key);
  if (!h || h.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    return false;
  }
  h.count++;
  return h.count > limit;
}

export const clientKey = (req: Request) =>
  req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
