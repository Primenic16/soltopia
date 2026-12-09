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

/** The whole crypto market (/global), trimmed to what the lessons use. */
export type GlobalRow = { totalMarketCapUsd: number; btcDominance: number; ethDominance: number | null; change24h: number | null; activeCryptos: number | null };

export async function getGlobal(): Promise<GlobalRow> {
  const r = await cgGet<{ data: { total_market_cap?: Record<string, number>; market_cap_percentage?: Record<string, number>; market_cap_change_percentage_24h_usd?: number; active_cryptocurrencies?: number } }>("/global");
  const d = r.data ?? {};
  return {
    totalMarketCapUsd: d.total_market_cap?.usd ?? NaN,
    btcDominance: d.market_cap_percentage?.btc ?? NaN,
    ethDominance: d.market_cap_percentage?.eth ?? null,
    change24h: d.market_cap_change_percentage_24h_usd ?? null,
    activeCryptos: d.active_cryptocurrencies ?? null,
  };
}
