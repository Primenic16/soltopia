// A small in-memory rate limit for /api/scan: at most `max` scans per `windowMs` per caller.
// Per server instance (a Cloudflare isolate), so it is a speed bump, not a hard wall; the 60 s
// scan cache is what really keeps CoinGecko calls low.
export function makeLimiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return function allow(key: string, now = Date.now()): { ok: boolean; retryAfterS: number } {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      hits.set(key, recent);
      return { ok: false, retryAfterS: Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000)) };
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k); // keep memory bounded
    return { ok: true, retryAfterS: 0 };
  };
}
