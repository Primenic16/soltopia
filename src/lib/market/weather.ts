// Market weather on Home (owner 2026-12-12, "CoinGecko powers the island", small version).
// The sky shows what the whole crypto market did in the LAST 24 hours (CoinGecko /global).
// It describes the past only: never a forecast, never a tip.
import { fmtPct } from "./candles.ts";

export type Weather = "sunny" | "cloudy" | "rainy";

/** ≥ +1% sun, between −1% and +1% clouds, ≤ −1% rain. null when CoinGecko gave no change. */
export function marketWeather(change24h: number | null | undefined): Weather | null {
  if (change24h === null || change24h === undefined || !Number.isFinite(change24h)) return null;
  if (change24h >= 1) return "sunny";
  if (change24h <= -1) return "rainy";
  return "cloudy";
}

const SKY: Record<Weather, string> = { sunny: "it's sunny on Soltopia", cloudy: "it's cloudy on Soltopia", rainy: "it's raining on Soltopia" };

/** Arnold's one line: "The whole crypto market is up 2.3% in the last 24 hours, so it's sunny on Soltopia." */
export function weatherLine(change24h: number | null | undefined): string | null {
  const w = marketWeather(change24h);
  if (!w) return null;
  const c = change24h as number;
  const pct = `${Math.abs(c).toFixed(1)}%`;
  const move = Math.abs(c) < 0.05 ? "about flat" : c > 0 ? `up ${pct}` : `down ${pct}`;
  return `The whole crypto market is ${move} in the last 24 hours, so ${SKY[w]}.`;
}

export { fmtPct };
