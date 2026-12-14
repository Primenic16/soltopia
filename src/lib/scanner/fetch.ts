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
import { buildList, FLOORS, parsePoolList, type ListKind, type MarketList } from "./lists";
import { buildResult, firstPoolAt, parsePools, timeframeFor, type ScanNetwork, type ScanResult } from "./scan";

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

/* ---------- the two free lists (Most traded / Biggest price rises), Solana only ---------- */


const MEGA = "/onchain/pools/megafilter";

/**
 * One list. First choice: /onchain/pools/megafilter (paid plans), sorted and floored by CoinGecko.
 * If that fails: /onchain/networks/solana/pools (volume sort) plus trending_pools, sorted here.
 * Our own floor and de-duplication run either way. `endpoint` says which source was used.
 */
async function marketList(kind: ListKind): Promise<MarketList> {
  const f = FLOORS[kind];
  const sort = kind === "volume" ? "h24_volume_usd_desc" : "h24_price_change_percentage_desc";
  const params: Record<string, string | number> = { networks: "solana", sort, reserve_in_usd_min: f.liquidityUsd, include: "base_token", page: 1 };
  if (f.volume24hUsd > 0) params.h24_volume_usd_min = f.volume24hUsd;
  try {
    const raw = await cgGet<unknown>(MEGA, params);
    const rows = buildList(parsePoolList(raw), kind);
    if (rows.length) return { kind, rows, endpoint: `${MEGA}?sort=${sort}`, fetchedAt: new Date().toISOString() };
  } catch {
    /* fall through to the open pool lists */
  }
  const [top, trending] = await Promise.all([
    cgGet<unknown>("/onchain/networks/solana/pools", { sort: "h24_volume_usd_desc", include: "base_token", page: 1 }),
    cgGet<unknown>("/onchain/networks/solana/trending_pools", { include: "base_token", duration: "24h", page: 1 }).catch(() => null),
  ]);
  const rows = buildList([...parsePoolList(top), ...parsePoolList(trending)], kind);
  return { kind, rows, endpoint: kind === "volume" ? "/onchain/networks/solana/pools?sort=h24_volume_usd_desc" : "/onchain/networks/solana/trending_pools", fetchedAt: new Date().toISOString() };
}

/** Both lists, shared by every player for 90 s. */
export async function cachedMarketLists(): Promise<{ volume: MarketList; gainers: MarketList }> {
  "use cache";
  cacheLife({ stale: 90, revalidate: 90, expire: 600 });
  const [volume, gainers] = await Promise.all([marketList("volume"), marketList("gainers")]);
  return { volume, gainers };
}
