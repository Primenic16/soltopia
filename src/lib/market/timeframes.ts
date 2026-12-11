// Timeframes for the pro chart, from what CoinGecko's API gives (keyless/demo plans):
// - /coins/{id}/ohlc: 1 day → 30-minute candles; 7–30 days → 4-hour candles.
// - /coins/{id}/market_chart: 1 day → a price every ~5 minutes.
// 15-minute and 1-hour candles are built from those 5-minute prices (first, highest, lowest, last
// price in each window), and the chart says so. Daily candles join six whole 4-hour candles.
import type { Candle } from "./candles.ts";

export const TIMEFRAMES = ["15m", "30m", "1h", "4h", "1d"] as const;
export type Timeframe = (typeof TIMEFRAMES)[number];

export const TF_LABEL: Record<Timeframe, string> = { "15m": "15m", "30m": "30m", "1h": "1H", "4h": "4H", "1d": "1D" };

/** How each timeframe is made, shown under the chart. */
export const TF_NOTE: Record<Timeframe, string> = {
  "15m": "15-minute candles built from CoinGecko's 5-minute prices, last 24 hours",
  "30m": "CoinGecko 30-minute candles, last 24 hours",
  "1h": "1-hour candles built from CoinGecko's 5-minute prices, last 24 hours",
  "4h": "CoinGecko 4-hour candles, last 14 days",
  "1d": "Daily candles from CoinGecko 4-hour candles, last 30 days",
};

/**
 * Groups [time, price] points into candles of `ms` length. Each candle is stamped with the end of
 * its window (CoinGecko's OHLC convention). The newest window may still be open: `live` says so.
 */
export function pricesToCandles(points: [number, number][], ms: number): { candles: Candle[]; liveLast: boolean } {
  const groups = new Map<number, number[]>();
  for (const [t, p] of points) {
    if (!Number.isFinite(t) || !Number.isFinite(p)) continue;
    const end = Math.floor(t / ms) * ms + ms;
    groups.set(end, [...(groups.get(end) ?? []), p]);
  }
  const candles = [...groups.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([t, ps]) => ({ t, o: ps[0], h: Math.max(...ps), l: Math.min(...ps), c: ps[ps.length - 1] }));
  const last = points[points.length - 1]?.[0] ?? 0;
  return { candles, liveLast: candles.length > 0 && candles[candles.length - 1].t > last };
}
