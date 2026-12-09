import "server-only";
// Cached CoinGecko reads. All players share one upstream call per cache window,
// which keeps us far under the rate limit (keyless: about 5 calls a minute).
import { cacheLife } from "next/cache";
import { getGlobal, getMarkets, getOhlcRows, type OhlcDays } from "@/lib/coingecko/client";
import { toCandles } from "./candles";
import { buildDailyRival, type RivalSeries } from "./rival";

export async function cachedOhlc(id: string, days: OhlcDays) {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  const candles = toCandles(await getOhlcRows(id, days));
  return { candles, fetchedAt: new Date().toISOString() };
}

export async function cachedMarkets(ids: string[]) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 120, expire: 600 });
  const rows = await getMarkets(ids);
  return { rows, fetchedAt: new Date().toISOString() };
}

export async function cachedGlobal() {
  "use cache";
  cacheLife({ stale: 120, revalidate: 300, expire: 900 });
  const global = await getGlobal();
  return { global, fetchedAt: new Date().toISOString() };
}

/**
 * Today's Daily Rival, built once per UTC day from the cached 30-day 4-hour
 * candles. Only days closed before 00:00 UTC are used, so every player gets
 * the same questions all day.
 */
export async function cachedRival(day: string) {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 6 * 3600, expire: 2 * 86400 });
  const series: RivalSeries[] = [];
  for (const c of RIVAL_COINS) {
    const { candles, fetchedAt } = await cachedOhlc(c.id, 30);
    series.push({ coin: c.id, coinName: c.name, candles4h: candles, fetchedAt });
  }
  return buildDailyRival(day, series);
}

export const RIVAL_COINS = [
  { id: "bitcoin", name: "Bitcoin" },
  { id: "ethereum", name: "Ethereum" },
  { id: "solana", name: "Solana" },
];
