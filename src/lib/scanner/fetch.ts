import "server-only";
// Server side of Arnold's market screen: four CoinGecko onchain (GeckoTerminal) calls per token,
// cached for 60 s so repeat scans of the same address share one upstream lookup.
// Endpoints (checked against live responses 2026-12-14):
//   /onchain/networks/{net}/tokens/{addr}           price, FDV, market cap, 24h volume, total liquidity
//   /onchain/networks/{net}/tokens/{addr}/info      GT score, holders, top-10 share, mint/freeze authority, honeypot
//   /onchain/networks/{net}/tokens/{addr}/pools     pools (deepest one drives the chart; oldest gives the age)
//   /onchain/networks/{net}/pools/{pool}/ohlcv/{tf} the chart, priced in USD for this token
import { cacheLife } from "next/cache";
import { cgGet, CoinGeckoError } from "@/lib/coingecko/client";
import { parsePoolList } from "./lists";
import { coinRowsFromMarkets, gainerIds, inOrder, newCoinIds, newTokenRows, risers, ROWS, sortedTokenRows, trendingIds, trendingTokenRows, type MarketKind, type MarketRow, type MarketTab, type MarketTabData } from "./market";
import { coinCard, coinCheck, RANGE_DAYS, tokenCard, type ChartRange, type CoinCheck, type InfoCard } from "./info";
import { buildResult, firstPoolAt, parsePools, timeframeFor, toCandles, type ScanNetwork, type ScanResult } from "./scan";

type Raw = { data?: unknown };

/** Lookups that fail softly: a missing extra (info, pools, chart) shows as "not available", never as a made-up value. */
async function soft(path: string, params?: Record<string, string | number>): Promise<Raw | null> {
  try {
    return await cgGet<Raw>(path, params);
  } catch (e) {
    if (e instanceof CoinGeckoError && e.status === 429) throw e; // rate limited: the whole scan fails (and is free)
    return null;
  }
}

/** One scan, or null when CoinGecko has no such token on that network. Errors other than "not found" throw. */
export async function cachedScan(network: ScanNetwork, address: string): Promise<ScanResult | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 300 });
  const base = `/onchain/networks/${network}/tokens/${encodeURIComponent(address)}`;
  let token: Raw;
  try {
    token = await cgGet<Raw>(base);
  } catch (e) {
    if (e instanceof CoinGeckoError && e.status === 404) return null;
    throw e;
  }
  const [info, poolsRaw] = await Promise.all([soft(`${base}/info`), soft(`${base}/pools`, { page: 1 })]);
  const pools = parsePools(poolsRaw);
  const now = Date.now();
  const tf = timeframeFor(firstPoolAt(pools), now);
  const chartPool = pools[0] ?? null;
  const chartPath = chartPool ? `/onchain/networks/${network}/pools/${encodeURIComponent(chartPool.address)}/ohlcv/${tf}` : null;
  // Price in USD for this token, whichever side of the pool it sits on: day candles for a month, 4-hour candles for a week.
  const ohlcv = chartPath ? await soft(chartPath, tf === "day" ? { limit: 30, currency: "usd", token: address } : { aggregate: 4, limit: 42, currency: "usd", token: address }) : null;
  return buildResult(
    network,
    address,
    { token, info, pools: poolsRaw, ohlcv, chartPool, timeframe: tf },
    { token: base, info: `${base}/info`, pools: `${base}/pools`, chart: chartPath },
    new Date(now).toISOString(),
    now,
  );
}

/* ---------- market tabs (Top · Trending · Gainers · Most traded · New), coins or Solana tokens ---------- */

const MEGA = "/onchain/pools/megafilter";
const MARKETS = "/coins/markets";
const marketsParams = { vs_currency: "usd", sparkline: true, price_change_percentage: "24h", page: 1 } as const;

/** /coins/markets for a list of ids, back in the given order. */
async function coinsById(ids: string[], isNew = false): Promise<MarketRow[]> {
  if (!ids.length) return [];
  const raw = await cgGet<unknown>(MARKETS, { ...marketsParams, ids: ids.join(","), per_page: ids.length });
  return inOrder(coinRowsFromMarkets(raw, isNew), ids);
}

async function coinTab(tab: MarketTab): Promise<{ rows: MarketRow[]; endpoint: string }> {
  switch (tab) {
    case "top":
      return { rows: coinRowsFromMarkets(await cgGet<unknown>(MARKETS, { ...marketsParams, order: "market_cap_desc", per_page: ROWS })), endpoint: `${MARKETS}?order=market_cap_desc` };
    case "volume":
      return { rows: coinRowsFromMarkets(await cgGet<unknown>(MARKETS, { ...marketsParams, order: "volume_desc", per_page: ROWS })), endpoint: `${MARKETS}?order=volume_desc` };
    case "trending":
      return { rows: await coinsById(trendingIds(await cgGet<unknown>("/search/trending")).slice(0, ROWS)), endpoint: "/search/trending" };
    case "new":
      return { rows: await coinsById(newCoinIds(await cgGet<unknown>("/coins/list/new")), true), endpoint: "/coins/list/new" };
    case "gainers":
      try {
        const ids = gainerIds(await cgGet<unknown>("/coins/top_gainers_losers", { vs_currency: "usd", duration: "24h", top_coins: 1000 }), ROWS * 2);
        const rows = risers(await coinsById(ids));
        if (rows.length) return { rows, endpoint: "/coins/top_gainers_losers" };
      } catch {
        /* not on this plan: sort the top 250 ourselves */
      }
      {
        const rows = risers(coinRowsFromMarkets(await cgGet<unknown>(MARKETS, { ...marketsParams, order: "market_cap_desc", per_page: 250 })));
        return { rows, endpoint: `${MARKETS}?order=market_cap_desc` };
      }
  }
}

async function tokenTab(tab: MarketTab): Promise<{ rows: MarketRow[]; endpoint: string }> {
  const mega = (sort: string, extra: Record<string, number> = {}) => cgGet<unknown>(MEGA, { networks: "solana", sort, reserve_in_usd_min: 50_000, include: "base_token", page: 1, ...extra });
  switch (tab) {
    case "top":
      // Pool liquidity on Solana is full of fake numbers (checked 2026-12-14: "BTC / SOL" claiming $40 trillion),
      // so "Top" uses CoinGecko's Solana Ecosystem category by market cap instead.
      return { rows: coinRowsFromMarkets(await cgGet<unknown>(MARKETS, { ...marketsParams, category: "solana-ecosystem", order: "market_cap_desc", per_page: ROWS })), endpoint: `${MARKETS}?category=solana-ecosystem` };
    case "trending":
      return { rows: trendingTokenRows(parsePoolList(await cgGet<unknown>("/onchain/networks/solana/trending_pools", { include: "base_token", duration: "24h", page: 1 }))), endpoint: "/onchain/networks/solana/trending_pools" };
    case "gainers":
      return { rows: sortedTokenRows(parsePoolList(await mega("h24_price_change_percentage_desc", { h24_volume_usd_min: 100_000 })), "gainers"), endpoint: `${MEGA}?sort=h24_price_change_percentage_desc` };
    case "volume":
      return { rows: sortedTokenRows(parsePoolList(await mega("h24_volume_usd_desc")), "volume"), endpoint: `${MEGA}?sort=h24_volume_usd_desc` };
    case "new":
      return { rows: newTokenRows(parsePoolList(await mega("pool_created_at_desc", { h24_volume_usd_min: 10_000 }))), endpoint: `${MEGA}?sort=pool_created_at_desc` };
  }
}

/** One tab, shared by every player for 90 s. */
export async function cachedTab(tab: MarketTab, kind: MarketKind): Promise<MarketTabData> {
  "use cache";
  cacheLife({ stale: 90, revalidate: 90, expire: 600 });
  const { rows, endpoint } = kind === "coins" ? await coinTab(tab) : await tokenTab(tab);
  return { tab, kind, rows, endpoint, fetchedAt: new Date().toISOString() };
}

/* ---------- free info cards ---------- */

/** A coin's card: one /coins/markets row and its /market_chart for the range. Null when CoinGecko has no such coin. */
export async function cachedCoinCard(id: string, range: ChartRange): Promise<InfoCard | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 600 });
  const chartPath = `/coins/${encodeURIComponent(id)}/market_chart`;
  const [m, chart] = await Promise.all([
    cgGet<unknown>(MARKETS, { vs_currency: "usd", ids: id, price_change_percentage: "24h", per_page: 1, page: 1 }),
    soft(chartPath, { vs_currency: "usd", days: RANGE_DAYS[range] }),
  ]);
  return coinCard(id, m, chart, range, { main: MARKETS, chart: chartPath }, new Date().toISOString());
}

const TOKEN_CANDLES: Record<Exclude<ChartRange, "1y">, { tf: "hour" | "day"; params: Record<string, number> }> = {
  "1d": { tf: "hour", params: { aggregate: 1, limit: 24 } },
  "7d": { tf: "hour", params: { aggregate: 4, limit: 42 } },
  "30d": { tf: "day", params: { limit: 30 } },
};

/** A token's card: /onchain token, its pools, and candles from the deepest pool. Null when not found. */
export async function cachedTokenCard(network: ScanNetwork, address: string, range: Exclude<ChartRange, "1y">): Promise<InfoCard | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 300 });
  const base = `/onchain/networks/${network}/tokens/${encodeURIComponent(address)}`;
  let token: Raw;
  try {
    token = await cgGet<Raw>(base);
  } catch (e) {
    if (e instanceof CoinGeckoError && e.status === 404) return null;
    throw e;
  }
  const poolsRaw = await soft(`${base}/pools`, { page: 1 });
  const deepest = parsePools(poolsRaw)[0] ?? null;
  // The pool's 24h change is for its base token: only use it when that is this token.
  const rawPool = Array.isArray(poolsRaw?.data) ? (poolsRaw.data as { attributes?: { address?: string; price_change_percentage?: { h24?: string } }; relationships?: { base_token?: { data?: { id?: string } } } }[]).find((p) => p.attributes?.address === deepest?.address) : undefined;
  const isBase = rawPool?.relationships?.base_token?.data?.id?.toLowerCase() === `${network}_${address}`.toLowerCase();
  const ch = isBase ? Number(rawPool?.attributes?.price_change_percentage?.h24) : NaN;
  const c = TOKEN_CANDLES[range];
  const chartPath = deepest ? `/onchain/networks/${network}/pools/${encodeURIComponent(deepest.address)}/ohlcv/${c.tf}` : null;
  const ohlcv = chartPath ? await soft(chartPath, { ...c.params, currency: "usd", token: address }) : null;
  return tokenCard(network, address, token, deepest ? { name: deepest.name, change24h: Number.isFinite(ch) ? ch : null } : null, toCandles(ohlcv), range, { main: base, chart: chartPath }, new Date().toISOString());
}

/* ---------- paid coin Full check ---------- */

export async function cachedCoinCheck(id: string): Promise<CoinCheck | null> {
  "use cache";
  cacheLife({ stale: 120, revalidate: 120, expire: 900 });
  const coinPath = `/coins/${encodeURIComponent(id)}`;
  let coin: unknown;
  try {
    coin = await cgGet<unknown>(coinPath, { localization: false, tickers: false, market_data: true, community_data: false, developer_data: false, sparkline: false });
  } catch (e) {
    if (e instanceof CoinGeckoError && e.status === 404) return null;
    throw e;
  }
  const tickers = await soft(`${coinPath}/tickers`, { page: 1 });
  return coinCheck(id, coin, tickers, { coin: coinPath, tickers: `${coinPath}/tickers` }, new Date().toISOString());
}
