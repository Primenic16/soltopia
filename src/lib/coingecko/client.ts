import "server-only";
import { coinGeckoConfig } from "./config";

export class CoinGeckoError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "CoinGeckoError";
  }
}

type Params = Record<string, string | number | boolean | undefined>;

/**
 * Server-side GET to CoinGecko. Adds the key header, times out after 10 s,
 * and turns failures into errors that never contain the key or headers.
 */
export async function cgGet<T>(path: string, params: Params = {}): Promise<T> {
  const { baseUrl, headers, plan } = coinGeckoConfig();
  const url = new URL(baseUrl + (path.startsWith("/") ? path : `/${path}`));
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) url.searchParams.set(k, String(v));
  }

  let res: Response;
  try {
    res = await fetch(url, { headers, signal: AbortSignal.timeout(10_000), cache: "no-store" });
  } catch {
    throw new CoinGeckoError(`CoinGecko unreachable (${path})`, 502);
  }

  if (!res.ok) {
    const hint =
      res.status === 401 || res.status === 403 || res.status === 400
        ? " Check COINGECKO_API_KEY and COINGECKO_API_PLAN."
        : res.status === 429
          ? " Rate limited."
          : "";
    throw new CoinGeckoError(`CoinGecko ${res.status} on ${path} (plan: ${plan}).${hint}`, res.status);
  }
  return (await res.json()) as T;
}

/**
 * /coins/{id}/ohlc. Candle size is chosen by CoinGecko from `days`
 * (measured 2026-12-09 on the keyless API): 1 day = 30-minute candles,
 * 7 and 30 days = 4-hour candles, 90+ days = 4-day candles. Daily candles
 * (`interval=daily`, `/ohlc/range`) need a paid plan.
 */
export type OhlcDays = 1 | 7 | 14 | 30;
export async function getOhlcRows(id: string, days: OhlcDays, vsCurrency = "usd"): Promise<unknown> {
  return cgGet<unknown>(`/coins/${encodeURIComponent(id)}/ohlc`, { vs_currency: vsCurrency, days });
}

/** /coins/{id}/market_chart?days=365: one price a day for a year (Kofi's Long View). */
export async function getYearChart(id: string, vsCurrency = "usd"): Promise<{ prices: [number, number][] }> {
  return cgGet<{ prices: [number, number][] }>(`/coins/${encodeURIComponent(id)}/market_chart`, { vs_currency: vsCurrency, days: 365 });
}

/** /coins/{id}/market_chart: with days=1, a price about every 5 minutes. */
export async function getMarketChart(id: string, days: 1, vsCurrency = "usd"): Promise<{ prices: [number, number][] }> {
  return cgGet<{ prices: [number, number][] }>(`/coins/${encodeURIComponent(id)}/market_chart`, { vs_currency: vsCurrency, days });
}

/** Row of /coins/markets, trimmed to the fields we use. */
export type MarketRow = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  total_volume: number;
  price_change_percentage_24h: number | null;
  market_cap_rank: number | null;
  circulating_supply: number | null;
  max_supply: number | null;
  last_updated: string;
};

export async function getMarkets(ids: string[], vsCurrency = "usd"): Promise<MarketRow[]> {
  const rows = await cgGet<MarketRow[]>("/coins/markets", {
    vs_currency: vsCurrency,
    ids: ids.join(","),
    order: "market_cap_desc",
    per_page: Math.min(ids.length, 250),
    page: 1,
    sparkline: false,
  });
  return rows.map((r) => ({
    id: r.id,
    symbol: r.symbol,
    name: r.name,
    image: r.image,
    current_price: r.current_price,
    market_cap: r.market_cap,
    total_volume: r.total_volume,
    price_change_percentage_24h: r.price_change_percentage_24h,
    market_cap_rank: r.market_cap_rank ?? null,
    circulating_supply: r.circulating_supply ?? null,
    max_supply: r.max_supply ?? null,
    last_updated: r.last_updated,
  }));
}

/** /coins/markets with the 24-hour % change (character strength, content/charCoins.ts): one call for all ids. */
export async function getMarkets24h(ids: string[], vsCurrency = "usd"): Promise<{ id: string; image: string; d1: number | null }[]> {
  const rows = await cgGet<(MarketRow & { price_change_percentage_24h_in_currency?: number | null })[]>("/coins/markets", {
    vs_currency: vsCurrency,
    ids: ids.join(","),
    per_page: Math.min(ids.length, 250),
    page: 1,
    sparkline: false,
    price_change_percentage: "24h",
  });
  const pct = (r: MarketRow & { price_change_percentage_24h_in_currency?: number | null }) =>
    typeof r.price_change_percentage_24h_in_currency === "number" ? r.price_change_percentage_24h_in_currency : typeof r.price_change_percentage_24h === "number" ? r.price_change_percentage_24h : null;
  return rows.map((r) => ({ id: r.id, image: r.image, d1: pct(r) }));
}

/** The whole crypto market (/global), trimmed to what the lessons use. */
export type GlobalRow = { totalMarketCapUsd: number; btcDominance: number; ethDominance: number | null; change24h: number | null; activeCryptos: number | null; fearGreed: { value: number; sentiment: string } | null };

export async function getGlobal(): Promise<GlobalRow> {
  const r = await cgGet<{ data: { total_market_cap?: Record<string, number>; market_cap_percentage?: Record<string, number>; market_cap_change_percentage_24h_usd?: number; active_cryptocurrencies?: number; fear_and_greed_index?: { value?: number; sentiment?: string } } }>("/global");
  const d = r.data ?? {};
  return {
    totalMarketCapUsd: d.total_market_cap?.usd ?? NaN,
    btcDominance: d.market_cap_percentage?.btc ?? NaN,
    ethDominance: d.market_cap_percentage?.eth ?? null,
    change24h: d.market_cap_change_percentage_24h_usd ?? null,
    activeCryptos: d.active_cryptocurrencies ?? null,
    // CoinGecko's own Fear & Greed index (0-100, in /global on all plans).
    fearGreed: typeof d.fear_and_greed_index?.value === "number" ? { value: d.fear_and_greed_index.value, sentiment: d.fear_and_greed_index.sentiment ?? "" } : null,
  };
}

/** Token addresses per network for one coin (/coins/{id} detail_platforms). Empty addresses are dropped. */
export async function getCoinPlatforms(id: string): Promise<{ id: string; name: string; symbol: string; platforms: Record<string, string> }> {
  const r = await cgGet<{ id: string; name: string; symbol: string; detail_platforms?: Record<string, { contract_address?: string }> }>(`/coins/${encodeURIComponent(id)}`, {
    localization: false, tickers: false, market_data: false, community_data: false, developer_data: false, sparkline: false,
  });
  const platforms: Record<string, string> = {};
  for (const [net, v] of Object.entries(r.detail_platforms ?? {})) {
    if (net && v?.contract_address) platforms[net] = v.contract_address;
  }
  return { id: r.id, name: r.name, symbol: r.symbol, platforms };
}

/** Top exchanges (/exchanges), trimmed. */
export async function getExchanges(perPage = 10) {
  const rows = await cgGet<{ id: string; name: string; year_established?: number | null; trade_volume_24h_btc?: number | null }[]>("/exchanges", { per_page: perPage, page: 1 });
  return rows.map((r) => ({ id: r.id, name: r.name, year_established: r.year_established ?? null, trade_volume_24h_btc: r.trade_volume_24h_btc ?? null }));
}

/** Coin search (/search), coins only. */
export async function searchCoins(query: string) {
  const r = await cgGet<{ coins?: { id: string; name: string; symbol: string; market_cap_rank?: number | null }[] }>("/search", { query });
  return (r.coins ?? []).map((c) => ({ id: c.id, name: c.name, symbol: c.symbol, market_cap_rank: c.market_cap_rank ?? null }));
}

/** All categories with market cap and volume (/coins/categories). */
export async function getCategories() {
  const rows = await cgGet<{ id: string; name: string; market_cap?: number | null; volume_24h?: number | null; market_cap_change_24h?: number | null }[]>("/coins/categories");
  return rows.map((c) => ({ id: c.id, name: c.name, market_cap: c.market_cap ?? null, volume_24h: c.volume_24h ?? null, market_cap_change_24h: c.market_cap_change_24h ?? null }));
}

/** Biggest coins in one category, with all-time-high distance and 7-day change (/coins/markets?category=). */
export async function getCategoryMarkets(category: string, perPage = 8) {
  const rows = await cgGet<{ id: string; name: string; market_cap?: number | null; ath_change_percentage?: number | null; price_change_percentage_7d_in_currency?: number | null }[]>("/coins/markets", {
    vs_currency: "usd", category, order: "market_cap_desc", per_page: perPage, page: 1, sparkline: false, price_change_percentage: "7d",
  });
  return rows.map((r) => ({ id: r.id, name: r.name, market_cap: r.market_cap ?? 0, ath_change_percentage: r.ath_change_percentage ?? null, price_change_percentage_7d_in_currency: r.price_change_percentage_7d_in_currency ?? null }));
}

/** One on-chain pool (GeckoTerminal data via CoinGecko /onchain, paid plans), trimmed. */
export type PoolRow = {
  name: string;
  dex: string;
  baseToken: string;
  quoteToken: string;
  liquidityUsd: number;
  volume24hUsd: number;
  buys24h: number;
  sells24h: number;
  createdAt: string | null;
};

type RawPool = {
  attributes: {
    name: string;
    reserve_in_usd?: string | null;
    volume_usd?: { h24?: string | null };
    transactions?: { h24?: { buys?: number; sells?: number } };
    pool_created_at?: string | null;
  };
  relationships?: { dex?: { data?: { id?: string } }; base_token?: { data?: { id?: string } }; quote_token?: { data?: { id?: string } } };
};

const toPool = (p: RawPool): PoolRow => ({
  name: p.attributes.name,
  dex: p.relationships?.dex?.data?.id ?? "",
  baseToken: (p.relationships?.base_token?.data?.id ?? "").replace(/^solana_/, ""),
  quoteToken: (p.relationships?.quote_token?.data?.id ?? "").replace(/^solana_/, ""),
  liquidityUsd: Number(p.attributes.reserve_in_usd ?? NaN),
  volume24hUsd: Number(p.attributes.volume_usd?.h24 ?? NaN),
  buys24h: p.attributes.transactions?.h24?.buys ?? 0,
  sells24h: p.attributes.transactions?.h24?.sells ?? 0,
  createdAt: p.attributes.pool_created_at ?? null,
});

/** Top Solana pools for one token mint (/onchain/networks/solana/tokens/{mint}/pools). */
export async function getSolanaTokenPools(mint: string): Promise<PoolRow[]> {
  const r = await cgGet<{ data?: RawPool[] }>(`/onchain/networks/solana/tokens/${encodeURIComponent(mint)}/pools`, { page: 1 });
  return (r.data ?? []).map(toPool);
}

/** Trending Solana pools (/onchain/networks/solana/trending_pools). */
export async function getSolanaTrendingPools(): Promise<PoolRow[]> {
  const r = await cgGet<{ data?: RawPool[] }>("/onchain/networks/solana/trending_pools", { page: 1 });
  return (r.data ?? []).map(toPool);
}

/** Row of /coins/markets with everything the Daily Rival uses (top coins by market cap). */
export type TopRow = MarketRow & {
  high_24h: number | null;
  low_24h: number | null;
  total_supply: number | null;
  ath: number | null;
  ath_change_percentage: number | null;
  ath_date: string | null;
  atl: number | null;
  atl_date: string | null;
  sparkline7d: number[];
  change: { h1: number | null; h24: number | null; d7: number | null; d30: number | null; y1: number | null };
};

/** Top `n` coins by market cap, one call: prices, supply, all-time high/low, 7-day sparkline, 1h–1y changes. */
export async function getTopMarkets(n = 50, category?: string, vsCurrency = "usd", page = 1): Promise<TopRow[]> {
  type Raw = MarketRow & Record<string, unknown> & { sparkline_in_7d?: { price?: number[] } };
  const rows = await cgGet<Raw[]>("/coins/markets", {
    vs_currency: vsCurrency,
    category,
    order: "market_cap_desc",
    per_page: Math.min(n, 250),
    page,
    sparkline: true,
    price_change_percentage: "1h,24h,7d,30d,1y",
  });
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const str = (v: unknown) => (typeof v === "string" ? v : null);
  return rows.map((r) => ({
    id: r.id,
    symbol: r.symbol,
    name: r.name,
    image: r.image,
    current_price: r.current_price,
    market_cap: r.market_cap,
    total_volume: r.total_volume,
    price_change_percentage_24h: num(r.price_change_percentage_24h),
    market_cap_rank: num(r.market_cap_rank),
    circulating_supply: num(r.circulating_supply),
    max_supply: num(r.max_supply),
    last_updated: r.last_updated,
    high_24h: num(r.high_24h),
    low_24h: num(r.low_24h),
    total_supply: num(r.total_supply),
    ath: num(r.ath),
    ath_change_percentage: num(r.ath_change_percentage),
    ath_date: str(r.ath_date),
    atl: num(r.atl),
    atl_date: str(r.atl_date),
    sparkline7d: (r.sparkline_in_7d?.price ?? []).filter((p): p is number => typeof p === "number" && Number.isFinite(p)),
    change: {
      h1: num(r.price_change_percentage_1h_in_currency),
      h24: num(r.price_change_percentage_24h_in_currency) ?? num(r.price_change_percentage_24h),
      d7: num(r.price_change_percentage_7d_in_currency),
      d30: num(r.price_change_percentage_30d_in_currency),
      y1: num(r.price_change_percentage_1y_in_currency),
    },
  }));
}

/** Coins trending on CoinGecko right now (/search/trending), most searched first. */
export async function getTrendingCoins(): Promise<{ id: string; name: string; symbol: string; market_cap_rank: number | null }[]> {
  const r = await cgGet<{ coins?: { item?: { id: string; name: string; symbol: string; market_cap_rank?: number | null } }[] }>("/search/trending");
  return (r.coins ?? []).flatMap((c) => (c.item ? [{ id: c.item.id, name: c.item.name, symbol: c.item.symbol, market_cap_rank: c.item.market_cap_rank ?? null }] : []));
}

/** A coin's own profile (/coins/{id}): CoinGecko's English description and a few facts. No market data. */
export type CoinProfile = { id: string; name: string; description: string; genesisDate: string | null; categories: string[]; hashingAlgorithm: string | null; homepage: string | null; image: string | null };
export async function getCoinProfile(id: string): Promise<CoinProfile> {
  const r = await cgGet<{
    id: string; name: string; description?: { en?: string }; genesis_date?: string | null; categories?: (string | null)[];
    hashing_algorithm?: string | null; links?: { homepage?: string[] }; image?: { large?: string };
  }>(`/coins/${encodeURIComponent(id)}`, { localization: false, tickers: false, market_data: false, community_data: false, developer_data: false, sparkline: false });
  const home = (r.links?.homepage ?? []).find((u) => typeof u === "string" && /^https:\/\//.test(u)) ?? null;
  return {
    id: r.id, name: r.name, description: r.description?.en ?? "", genesisDate: r.genesis_date ?? null,
    categories: (r.categories ?? []).filter((c): c is string => typeof c === "string" && c.length > 0),
    hashingAlgorithm: r.hashing_algorithm ?? null, homepage: home, image: r.image?.large ?? null,
  };
}
