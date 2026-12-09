// Pure candle maths. No imports with side effects, so it runs in the browser,
// on the server and in node tests alike. Every number here is computed from
// real CoinGecko candles; nothing is generated.

/** One OHLC candle. `t` is the candle's close time in ms (CoinGecko convention). */
export type Candle = { t: number; o: number; h: number; l: number; c: number };

/** CoinGecko /coins/{id}/ohlc rows: [time, open, high, low, close]. */
export function toCandles(rows: unknown): Candle[] {
  if (!Array.isArray(rows)) throw new Error("OHLC response is not an array");
  const out: Candle[] = [];
  for (const r of rows) {
    if (!Array.isArray(r) || r.length < 5) continue;
    const [t, o, h, l, c] = r.map(Number);
    if ([t, o, h, l, c].every(Number.isFinite) && h >= l) out.push({ t, o, h, l, c });
  }
  out.sort((a, b) => a.t - b.t);
  return out;
}

export type CandleKind = "bullish" | "bearish" | "flat";

export function kindOf(c: Candle): CandleKind {
  if (c.c > c.o) return "bullish";
  if (c.c < c.o) return "bearish";
  return "flat";
}

export const range = (c: Candle) => c.h - c.l;
export const body = (c: Candle) => Math.abs(c.c - c.o);
export const upperWick = (c: Candle) => c.h - Math.max(c.o, c.c);
export const lowerWick = (c: Candle) => Math.min(c.o, c.c) - c.l;

/** Index of the candle with the largest high-low range. Ties go to the first. */
export function widestCandle(cs: Candle[]): number {
  let best = 0;
  cs.forEach((c, i) => {
    if (range(c) > range(cs[best])) best = i;
  });
  return best;
}

/** True when `i` beats every other candle's range by at least `margin` (relative). */
export function clearlyWidest(cs: Candle[], i: number, margin = 0.1): boolean {
  const r = range(cs[i]);
  return cs.every((c, j) => j === i || range(c) * (1 + margin) <= r);
}

export type Trend = "up" | "down" | "sideways";

export type TrendReading = {
  trend: Trend | "unclear";
  /** % change from the first open to the last close */
  changePct: number;
  /** least-squares slope of closes, as % of the mean close per candle */
  slopePctPerCandle: number;
  first: number;
  last: number;
  high: number;
  low: number;
};

/**
 * Rule used to grade trend questions (shown to the player in the feedback):
 *   up       = price ended at least `strong`% higher AND the fitted line rises
 *   down     = price ended at least `strong`% lower AND the fitted line falls
 *   sideways = price ended within `flat`% of where it started
 *   anything in between is "unclear" and is never used as a question.
 */
export function readTrend(cs: Candle[], strong = 5, flat = 2): TrendReading {
  if (cs.length < 2) throw new Error("need at least 2 candles");
  const first = cs[0].o;
  const last = cs[cs.length - 1].c;
  const changePct = ((last - first) / first) * 100;

  const n = cs.length;
  const xs = cs.map((_, i) => i);
  const ys = cs.map((c) => c.c);
  const mx = (n - 1) / 2;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  const slopePctPerCandle = ((num / den) / my) * 100;

  let trend: TrendReading["trend"] = "unclear";
  if (changePct >= strong && slopePctPerCandle > 0) trend = "up";
  else if (changePct <= -strong && slopePctPerCandle < 0) trend = "down";
  else if (Math.abs(changePct) <= flat) trend = "sideways";

  return {
    trend,
    changePct,
    slopePctPerCandle,
    first,
    last,
    high: Math.max(...cs.map((c) => c.h)),
    low: Math.min(...cs.map((c) => c.l)),
  };
}

/** Rounds a price for display with sensible precision. */
export function fmtPrice(v: number): string {
  if (v >= 1000) return v.toLocaleString("en-US", { maximumFractionDigits: 0 });
  if (v >= 1) return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return v.toPrecision(3);
}

export const fmtPct = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(2)}%`;
