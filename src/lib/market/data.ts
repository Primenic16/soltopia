import "server-only";
// Cached CoinGecko reads. All players share one upstream call per cache window,
// which keeps us far under the rate limit (keyless: about 5 calls a minute).
import { cacheLife } from "next/cache";
import { getCategories, getCategoryMarkets, getCoinPlatforms, getSolanaTokenPools, getSolanaTrendingPools, getExchanges, getGlobal, getMarketChart, getMarkets, getOhlcRows, getCoinProfile, getTopMarkets, getTrendingCoins, searchCoins, cgGet, type OhlcDays, type TopRow } from "@/lib/coingecko/client";
import { toCandles } from "./candles";
import { buildDailyRival, seeded, type RivalSeries } from "./rival";
import { isCopy, isStable, type PoolCoin, type RivalMarket } from "./rivalPool";
import { buildDesk, DESK_COINS } from "./desk";
import { bandOf, buildCoinDesk, pickCoin, shiftOf } from "./coinDesk";
import { buildBillboard, buildPulse, buildStalls, BILLBOARD_COINS, type StallRow } from "./billboard";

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

const toPool = (r: TopRow): PoolCoin => ({
  id: r.id, name: r.name, symbol: r.symbol, price: r.current_price, mcap: r.market_cap, vol: r.total_volume, rank: r.market_cap_rank,
  circ: r.circulating_supply, max: r.max_supply, high24: r.high_24h, low24: r.low_24h,
  ath: r.ath, athPct: r.ath_change_percentage, athDate: r.ath_date, atl: r.atl, spark: r.sparkline7d,
  h1: r.change.h1, h24: r.change.h24, d7: r.change.d7, d30: r.change.d30, y1: r.change.y1,
});

/**
 * The Daily Rival's market snapshot for a UTC day: top 50 coins (every field,
 * 7-day sparklines), the Solana ecosystem, trending searches and the global
 * market. Taken once and kept all day, so everyone at a level gets the same quiz.
 */
export async function cachedRivalMarket(day: string): Promise<RivalMarket> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 86400, expire: 2 * 86400 });
  void day;
  const [top, sol, trending, global] = await Promise.all([
    getTopMarkets(50),
    getTopMarkets(15, "solana-ecosystem").catch(() => [] as TopRow[]),
    getTrendingCoins().catch(() => []),
    getGlobal().catch(() => null),
  ]);
  return {
    coins: top.map(toPool),
    solana: sol.map(toPool),
    trending: trending.map((t) => ({ id: t.id, name: t.name, symbol: t.symbol, rank: t.market_cap_rank })),
    global: global ? { totalMarketCapUsd: global.totalMarketCapUsd, btcDominance: global.btcDominance, ethDominance: global.ethDominance, change24h: global.change24h } : null,
    fetchedAt: new Date().toISOString(),
  };
}

/**
 * Today's Daily Rival at a level (worlds reached, 1 to 6). Chart questions use
 * 30 days of 4-hour candles for 3 coins picked from the top 50 for the day
 * (only days closed before 00:00 UTC); the rest come from the market snapshot.
 */
export async function cachedRival(day: string, level = 6) {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 6 * 3600, expire: 2 * 86400 });
  const market = await cachedRivalMarket(day);
  const pool = market.coins.filter((c) => !isStable(c) && !isCopy(c)).slice(0, 30);
  const rnd = seeded(`rival-featured-${day}`);
  const featured = [...pool].sort((a, b) => a.id.localeCompare(b.id)).map((c) => ({ c, k: rnd() })).sort((a, b) => a.k - b.k).slice(0, 3).map((x) => x.c);
  const series: RivalSeries[] = [];
  for (const c of featured.length ? featured : RIVAL_COINS.map((x) => ({ id: x.id, name: x.name }))) {
    const { candles, fetchedAt } = await cachedOhlc(c.id, 30);
    series.push({ coin: c.id, coinName: c.name, candles4h: candles, fetchedAt });
  }
  return buildDailyRival(day, series, market, level);
}

export const RIVAL_COINS = [
  { id: "bitcoin", name: "Bitcoin" },
  { id: "ethereum", name: "Ethereum" },
  { id: "solana", name: "Solana" },
];

/** Arnold's billboard: live prices, refreshed every couple of minutes for everyone. */
export async function cachedBillboard() {
  // /global and the stalls are nice-to-haves: the coin prices still show if either fails.
  const [{ rows, fetchedAt }, global, top] = await Promise.all([
    cachedMarkets([...BILLBOARD_COINS]),
    cachedGlobal().catch(() => null),
    cachedStallRows().catch(() => null),
  ]);
  return {
    ...buildBillboard(rows, fetchedAt),
    market: buildPulse(global?.global ?? null),
    marketAt: global?.fetchedAt ?? null,
    stalls: top ? buildStalls(top.rows) : null,
    stallsAt: top?.fetchedAt ?? null,
  };
}

/** The top coins for Home's market stalls: one small /coins/markets call, trimmed and cached for everyone. */
async function cachedStallRows() {
  "use cache";
  cacheLife({ stale: 60, revalidate: 120, expire: 600 });
  const rows = await getMarkets6();
  return { rows, fetchedAt: new Date().toISOString() };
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

/**
 * Arnold's Desk coin of the shift (8-hour UTC shift: high, mid, then low cap).
 * The ranking is read once per shift; the coin's CoinGecko profile is cached a day.
 */
export async function cachedCoinDesk(shiftKey: string) {
  "use cache";
  cacheLife({ stale: 1800, revalidate: 8 * 3600, expire: 86400 });
  const shift = shiftOf(new Date(`${shiftKey}:00:00Z`));
  const band = bandOf(shift);
  const pages = band === "low" ? [1, 2] : [1];
  const rows = (await Promise.all(pages.map((p) => getTopMarkets(250, undefined, "usd", p)))).flat();
  const fetchedAt = new Date().toISOString();
  const coin = pickCoin(shift, rows);
  if (!coin) return null;
  const profile = await cachedCoinProfile(coin.id).catch(() => null);
  return buildCoinDesk(shift, coin, profile, fetchedAt);
}

async function cachedCoinProfile(id: string) {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 86400, expire: 7 * 86400 });
  return getCoinProfile(id);
}

/** Top 6 by market cap, no sparkline, only the fields a stall needs. */
async function getMarkets6(): Promise<StallRow[]> {
  const rows = await cgGet<StallRow[]>("/coins/markets", { vs_currency: "usd", order: "market_cap_desc", per_page: 6, page: 1, sparkline: false });
  return rows.map((r) => ({ id: r.id, symbol: r.symbol, name: r.name, image: r.image ?? null, current_price: r.current_price, market_cap: r.market_cap, price_change_percentage_24h: r.price_change_percentage_24h, market_cap_rank: r.market_cap_rank }));
}
