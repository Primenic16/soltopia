import "server-only";
// Cached CoinGecko reads. All players share one upstream call per cache window,
// which keeps us far under the rate limit (keyless: about 5 calls a minute).
import { cacheLife } from "next/cache";
import { getCategories, getCategoryMarkets, getCoinPlatforms, getSolanaTokenPools, getSolanaTrendingPools, getExchanges, getGlobal, getMarketChart, getMarkets, getOhlcRows, searchCoins, type OhlcDays } from "@/lib/coingecko/client";
import { toCandles } from "./candles";
import { buildDailyRival, type RivalSeries } from "./rival";
import { buildDesk, DESK_COINS } from "./desk";
import { buildBillboard, BILLBOARD_COINS } from "./billboard";

export async function cachedOhlc(id: string, days: OhlcDays) {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  const candles = toCandles(await getOhlcRows(id, days));
  return { candles, fetchedAt: new Date().toISOString() };
}

export async function cachedPrices5m(id: string) {
  "use cache";
  cacheLife({ stale: 120, revalidate: 300, expire: 1800 });
  const { prices } = await getMarketChart(id, 1);
  return { prices, fetchedAt: new Date().toISOString() };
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

// Topic data for Worlds 2 and 6. These change slowly, so they're cached longer.
export async function cachedPlatforms(id: string) {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 6 * 3600, expire: 86400 });
  return { coin: await getCoinPlatforms(id), fetchedAt: new Date().toISOString() };
}

export async function cachedExchanges() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  return { rows: await getExchanges(10), fetchedAt: new Date().toISOString() };
}

export async function cachedSearch(query: string) {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 6 * 3600, expire: 86400 });
  return { results: await searchCoins(query), fetchedAt: new Date().toISOString() };
}

export async function cachedCategories() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  return { rows: await getCategories(), fetchedAt: new Date().toISOString() };
}

export async function cachedCategoryMarkets(category: string) {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  return { rows: await getCategoryMarkets(category), fetchedAt: new Date().toISOString() };
}

// On-chain Solana pools (paid plans only).
export async function cachedSolPools() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  return { pools: await getSolanaTokenPools(SOL_MINT), fetchedAt: new Date().toISOString() };
}

export async function cachedTrendingPools() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  return { pools: await getSolanaTrendingPools(), fetchedAt: new Date().toISOString() };
}

const SOL_MINT = "So11111111111111111111111111111111111111112";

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

/** Arnold's billboard: live prices, refreshed every couple of minutes for everyone. */
export async function cachedBillboard() {
  const { rows, fetchedAt } = await cachedMarkets([...BILLBOARD_COINS]);
  return buildBillboard(rows, fetchedAt);
}

/**
 * Arnold's Desk for a UTC day: built from the first market snapshot of that
 * day and kept all day, so every player answers the same question.
 */
export async function cachedDesk(day: string) {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 86400, expire: 2 * 86400 });
  const { rows, fetchedAt } = await cachedMarkets([...DESK_COINS]);
  return buildDesk(day, rows, fetchedAt);
}
