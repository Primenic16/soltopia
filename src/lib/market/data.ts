import "server-only";
// Cached CoinGecko reads. All players share one upstream call per cache window,
// which keeps us far under the rate limit (keyless: about 5 calls a minute).
import { cacheLife } from "next/cache";
import { STAT_COIN_IDS, type CoinWeek } from "@/content/charCoins";
import { getCategories, getCategoryMarkets, getCoinPlatforms, getSolanaTokenPools, getSolanaTrendingPools, getExchanges, getGlobal, getMarketChart, getMarkets, getMarkets24h, getOhlcRows, getCoinProfile, getTopMarkets, getTrendingCoins, searchCoins, type OhlcDays, type TopRow } from "@/lib/coingecko/client";
import { toCandles } from "./candles";
import { buildDailyRival, seeded, type RivalSeries } from "./rival";
import { isCopy, isStable, type PoolCoin, type RivalMarket } from "./rivalPool";
import { buildDesk, DESK_COINS } from "./desk";
import { bandOf, buildCoinDesk, PAPER_CATEGORY, pickCoins, shiftOf } from "./coinDesk";
import { buildBillboard, buildPulse, buildStalls, BILLBOARD_COINS, safeCoinImage } from "./billboard";
import { FEATURED_COINS, preferFeatured } from "./featured";
import type { ArenaLiveData } from "./arenaLive";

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
  // Chart coins come from the owner's featured set when they're in today's top 30 (2026-12-12).
  const pool = preferFeatured(market.coins.filter((c) => !isStable(c) && !isCopy(c)).slice(0, 30));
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
  // One cached /coins/markets call for Arnold's board and the featured coins (strip + stalls);
  // /global is a nice-to-have: the prices still show if it fails.
  const ids = [...new Set<string>([...BILLBOARD_COINS, ...FEATURED_COINS])];
  const [{ rows, fetchedAt }, global] = await Promise.all([cachedMarkets(ids), cachedGlobal().catch(() => null)]);
  return {
    ...buildBillboard(rows, fetchedAt),
    market: buildPulse(global?.global ?? null),
    marketAt: global?.fetchedAt ?? null,
    stalls: buildStalls(rows, FEATURED_COINS),
    stallsAt: fetchedAt,
  };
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
  // Walk the shift's candidates and skip any whose CoinGecko categories mark a tokenised security,
  // stablecoin or wrapped copy (owner 2026-12-13: "make sure Arnold's coins are legit").
  for (const coin of pickCoins(shift, rows, 6)) {
    const profile = await cachedCoinProfile(coin.id).catch(() => null);
    if (profile?.categories.some((c) => PAPER_CATEGORY.test(c))) continue;
    return buildCoinDesk(shift, coin, profile, fetchedAt);
  }
  return null;
}

async function cachedCoinProfile(id: string) {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 86400, expire: 7 * 86400 });
  return getCoinProfile(id);
}

/** CoinGecko's trending searches, shared by everyone for 5 minutes (Arena live questions). */
export async function cachedTrending() {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 900 });
  const coins = await getTrendingCoins();
  return { coins: coins.map((c) => ({ id: c.id, name: c.name, symbol: c.symbol })), fetchedAt: new Date().toISOString() };
}

/** Every character's coin, 24-hour change (content/charCoins.ts). One call, shared by everyone for about 5 minutes. */
export async function cachedCoinWeek(): Promise<CoinWeek> {
  "use cache";
  cacheLife({ stale: 120, revalidate: 300, expire: 3600 });
  // USDC rides along in the same call for its logo only: the starters' strength is fixed at 100% and never reads its change.
  const rows = await getMarkets24h([...STAT_COIN_IDS, "usd-coin"]);
  return { fetchedAt: new Date().toISOString(), coins: Object.fromEntries(rows.map((r) => [r.id, { d1: r.id === "usd-coin" ? null : r.d1, image: safeCoinImage(r.image)?.replace("/large/", "/small/") ?? null }])) };
}

/** Coins the Arena's live questions ask about: the featured coins and a few other large, well-known ones. */
export const ARENA_LIVE_COINS = [...FEATURED_COINS, "ripple", "dogecoin", "cardano", "tron"];
/** Coins whose 24-hour line is fetched for the up/down question: the featured ones. */
export const ARENA_CHART_COINS = [...FEATURED_COINS];

/**
 * The data behind a mentor fight's live questions, from the shared caches (each part keeps its own fetch time,
 * and buildArenaLive drops any part older than 15 minutes). A part that fails is simply missing.
 */
export async function arenaLiveData(): Promise<ArenaLiveData> {
  const [m, g, t, lines] = await Promise.all([
    cachedMarkets([...ARENA_LIVE_COINS]).catch(() => null),
    cachedGlobal().catch(() => null),
    cachedTrending().catch(() => null),
    // 24-hour price lines for the up/down question (shown with it), shared 5-minute caches.
    Promise.all(ARENA_CHART_COINS.map((id) => cachedPrices5m(id).then((c) => [id, c] as const).catch(() => null))),
  ]);
  return {
    markets: m ? { coins: m.rows.map((r) => ({ id: r.id, name: r.name, symbol: r.symbol, mcap: r.market_cap, h24: r.price_change_percentage_24h })), fetchedAt: m.fetchedAt } : null,
    global: g ? { btcDominance: g.global.btcDominance, ethDominance: g.global.ethDominance, fearGreed: g.global.fearGreed ? { value: g.global.fearGreed.value } : null, fetchedAt: g.fetchedAt } : null,
    trending: t,
    charts: Object.fromEntries(lines.filter((x) => x !== null)),
  };
}
