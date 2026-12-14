// The market tabs on Arnold's Big Screen, laid out like CoinGecko's own app (owner 2026-12-14):
// Top · Trending · Gainers · Most traded · New, each for Coins or Solana tokens. Free to look at.
// Pure: parsers for CoinGecko responses (checked live 2026-12-14). Tests: tests/scannerMarket.test.ts.
import { buildList, passesFloor, type ListRow } from "./lists.ts";

export type MarketTab = "top" | "trending" | "gainers" | "volume" | "new";
export type MarketKind = "coins" | "tokens";

export const TABS: { id: MarketTab; label: string }[] = [
  { id: "top", label: "Top" },
  { id: "trending", label: "Trending" },
  { id: "gainers", label: "Gainers" },
  { id: "volume", label: "Most traded" },
  { id: "new", label: "New" },
];
export const isTab = (v: unknown): v is MarketTab => TABS.some((t) => t.id === v);
export const isKind = (v: unknown): v is MarketKind => v === "coins" || v === "tokens";

/** What a row opens: a coin (CoinGecko id) or a Solana token (mint address). */
export type MarketRow = {
  type: "coin" | "token";
  /** Coin id for coins, mint address for tokens. */
  id: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
  priceUsd: number | null;
  change24h: number | null;
  volume24hUsd: number | null;
  rank: number | null;
  /** Up to SPARK_POINTS prices over 7 days (coins only; free with /coins/markets). */
  spark: number[] | null;
  liquidityUsd: number | null;
  poolCreatedAt: string | null;
  isNew: boolean;
};

export type MarketTabData = { tab: MarketTab; kind: MarketKind; rows: MarketRow[]; endpoint: string; fetchedAt: string };

export const ROWS = 10;
export const SPARK_POINTS = 28;
/** Gainers (coins): CoinGecko already limits to the top 1000 coins by market cap; we also want real trading. */
export const COIN_GAINER_MIN_VOLUME = 100_000;

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const num = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number(v.replace(/[$,\s]/g, "")) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : null;
};
const str = (v: unknown): string | null => (typeof v === "string" && v.length ? v : null);

export function safeImage(u: string | null): string | null {
  if (!u) return null;
  try {
    const url = new URL(u);
    return url.protocol === "https:" && /(^|\.)(coingecko\.com|geckoterminal\.com)$/.test(url.hostname) ? u : null;
  } catch {
    return null;
  }
}

/** Evenly thins a series to at most `n` points, keeping the first and last. */
export function thin(v: number[], n: number): number[] {
  if (v.length <= n) return v;
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(v[Math.round((i * (v.length - 1)) / (n - 1))]);
  return out;
}

/** Rows of /coins/markets (sparkline=true). Order is kept: the caller asked CoinGecko for it. */
export function coinRowsFromMarkets(raw: unknown, isNew = false): MarketRow[] {
  if (!Array.isArray(raw)) return [];
  const out: MarketRow[] = [];
  for (const r0 of raw) {
    const r = obj(r0);
    const id = str(r.id);
    if (!id) continue;
    const spark = (obj(r.sparkline_in_7d).price as unknown[] | undefined)?.filter((p): p is number => typeof p === "number" && Number.isFinite(p)) ?? [];
    const mcapRank = num(r.market_cap_rank);
    out.push({
      type: "coin",
      id,
      name: str(r.name) ?? id,
      symbol: (str(r.symbol) ?? "?").toUpperCase(),
      imageUrl: safeImage(str(r.image)),
      priceUsd: num(r.current_price),
      change24h: num(r.price_change_percentage_24h_in_currency) ?? num(r.price_change_percentage_24h),
      volume24hUsd: num(r.total_volume),
      rank: mcapRank,
      spark: spark.length >= 2 ? thin(spark, SPARK_POINTS) : null,
      liquidityUsd: null,
      poolCreatedAt: null,
      isNew,
    });
  }
  return out;
}

/** Puts markets rows back in the order of `ids` (trending rank, newest first). Ids CoinGecko didn't return are dropped. */
export function inOrder(rows: MarketRow[], ids: string[]): MarketRow[] {
  const by = new Map(rows.map((r) => [r.id, r]));
  return ids.flatMap((id) => (by.has(id) ? [by.get(id)!] : []));
}

/** Coin ids from /search/trending, most searched first. */
export function trendingIds(raw: unknown): string[] {
  const coins = obj(raw).coins;
  if (!Array.isArray(coins)) return [];
  return coins.map((c) => str(obj(obj(c).item).id)).filter((x): x is string => !!x);
}

/** Newest coin ids from /coins/list/new (newest first). */
export function newCoinIds(raw: unknown, n = ROWS): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((r) => ({ id: str(obj(r).id), at: num(obj(r).activated_at) ?? 0 }))
    .filter((r): r is { id: string; at: number } => !!r.id)
    .sort((a, b) => b.at - a.at)
    .slice(0, n)
    .map((r) => r.id);
}

/** Ids of /coins/top_gainers_losers top_gainers that pass the volume floor, biggest rise first. */
export function gainerIds(raw: unknown, n = ROWS): string[] {
  const g = obj(raw).top_gainers;
  if (!Array.isArray(g)) return [];
  return g
    .map((r) => ({ id: str(obj(r).id), ch: num(obj(r).usd_24h_change), vol: num(obj(r).usd_24h_vol) }))
    .filter((r): r is { id: string; ch: number; vol: number } => !!r.id && r.ch !== null && r.ch > 0 && r.vol !== null && r.vol >= COIN_GAINER_MIN_VOLUME)
    .sort((a, b) => b.ch - a.ch)
    .slice(0, n)
    .map((r) => r.id);
}

/**
 * Coin rows that really rose, biggest first, by the price feed's own 24h change. The gainers feed and
 * /coins/markets measure "24h" a moment apart, so a coin can be a gainer in one and slightly down in the other.
 */
export function risers(rows: MarketRow[], n = ROWS): MarketRow[] {
  return rows
    .filter((r) => r.change24h !== null && r.change24h > 0 && (r.volume24hUsd ?? 0) >= COIN_GAINER_MIN_VOLUME)
    .sort((a, b) => (b.change24h ?? 0) - (a.change24h ?? 0))
    .slice(0, n);
}

/** A Solana token row from an onchain pool row. */
export function tokenRow(r: ListRow, isNew = false): MarketRow {
  return { type: "token", id: r.address, name: r.name, symbol: r.symbol, imageUrl: r.imageUrl, priceUsd: r.priceUsd, change24h: r.change24h, volume24hUsd: r.volume24hUsd, rank: null, spark: null, liquidityUsd: r.liquidityUsd, poolCreatedAt: r.poolCreatedAt, isNew };
}

/** Trending pools: our liquidity floor and de-duplication, CoinGecko's trending order kept. */
export function trendingTokenRows(rows: ListRow[]): MarketRow[] {
  const seen = new Set<string>();
  return rows
    .filter((r) => passesFloor(r, "volume"))
    .filter((r) => (seen.has(r.address) ? false : (seen.add(r.address), true)))
    .slice(0, ROWS)
    .map((r) => tokenRow(r));
}

/** New pools (already newest first and floored by megafilter): floor again, de-dupe, keep order. */
export function newTokenRows(rows: ListRow[]): MarketRow[] {
  const seen = new Set<string>();
  return rows
    .filter((r) => passesFloor(r, "volume"))
    .filter((r) => (seen.has(r.address) ? false : (seen.add(r.address), true)))
    .slice(0, ROWS)
    .map((r) => tokenRow(r, true));
}

export const sortedTokenRows = (rows: ListRow[], kind: "volume" | "gainers") => buildList(rows, kind, ROWS).map((r) => tokenRow(r));

export type MarketChip = { id: "new" | "thin" | "low"; level: "bad" | "warn"; label: string };

/** Warning chips on a market row, from the scanner's own risk lines (scan.ts RISK). */
export function marketChips(r: MarketRow, now: number, risk = { newDays: 7, lowLiquidityUsd: 50_000, thinLiquidityUsd: 250_000 }): MarketChip[] {
  const out: MarketChip[] = [];
  const days = r.poolCreatedAt ? (now - Date.parse(r.poolCreatedAt)) / 86_400_000 : null;
  if (r.isNew || (days !== null && Number.isFinite(days) && days < risk.newDays)) out.push({ id: "new", level: "bad", label: "Brand new" });
  if (r.type === "token" && r.liquidityUsd !== null) {
    if (r.liquidityUsd < risk.lowLiquidityUsd) out.push({ id: "low", level: "bad", label: "Low liquidity" });
    else if (r.liquidityUsd < risk.thinLiquidityUsd) out.push({ id: "thin", level: "warn", label: "Thin pool" });
  }
  return out;
}

/** One line under each tab saying what it lists. */
export const TAB_NOTE: Record<MarketKind, Record<MarketTab, string>> = {
  coins: {
    top: "Biggest coins by market cap",
    trending: "Most searched on CoinGecko right now",
    gainers: "Biggest 24h price rises among the top 1,000 coins",
    volume: "Most traded coins in the last 24 hours",
    new: "Coins CoinGecko listed most recently",
  },
  tokens: {
    top: "Biggest Solana coins and tokens by market cap",
    trending: "Solana tokens trending on GeckoTerminal",
    gainers: "Biggest 24h price rises in Solana pools with $50k+ in them",
    volume: "Most traded Solana tokens in pools with $50k+ in them",
    new: "Newest Solana pools with $50k+ in them",
  },
};
