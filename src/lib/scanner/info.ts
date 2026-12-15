// The free info card (any coin or token) and the paid coin Full check on Arnold's Big Screen
// (owner 2026-12-14: "make it work like the CoinGecko app"). Free: price, chart, market cap/FDV,
// volume, 24h change. Paid (20 $TOPIA): the token risk checklist (scan.ts) or, for coins, supply,
// all-time high, rank, volume vs size, exchanges and categories. Pure; fields checked live 2026-12-14.
import type { RiskFlag } from "./scan.ts";
import { safeImage, thin } from "./market.ts";

export type ChartRange = "1d" | "7d" | "30d" | "1y";
export const COIN_RANGES: ChartRange[] = ["1d", "7d", "30d", "1y"];
export const TOKEN_RANGES: ChartRange[] = ["1d", "7d", "30d"];
export const RANGE_DAYS: Record<ChartRange, number> = { "1d": 1, "7d": 7, "30d": 30, "1y": 365 };
export const isRange = (v: unknown): v is ChartRange => v === "1d" || v === "7d" || v === "30d" || v === "1y";
export const CHART_POINTS = 120;

const COIN_ID = /^[a-z0-9][a-z0-9-]{0,79}$/;
export const isCoinId = (v: unknown): v is string => typeof v === "string" && COIN_ID.test(v);

export type InfoCard = {
  type: "coin" | "token";
  /** Coin id, or token address. */
  id: string;
  network: "solana" | "base" | "eth" | null;
  name: string;
  symbol: string;
  imageUrl: string | null;
  coingeckoId: string | null;
  priceUsd: number | null;
  change24h: number | null;
  /** Where the 24h change comes from, in plain words. */
  changeNote: string;
  marketCapUsd: number | null;
  fdvUsd: number | null;
  volume24hUsd: number | null;
  liquidityUsd: number | null;
  rank: number | null;
  high24hUsd: number | null;
  low24hUsd: number | null;
  chart: { range: ChartRange; points: [number, number][]; note: string } | null;
  endpoints: { main: string; chart: string | null };
  fetchedAt: string;
};

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const num = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : null;
};
const str = (v: unknown): string | null => (typeof v === "string" && v.length ? v : null);

/** [time ms, price] pairs, oldest first, finite and positive only, thinned for the phone. */
export function cleanPoints(pairs: unknown): [number, number][] {
  if (!Array.isArray(pairs)) return [];
  const ok = pairs
    .filter((p): p is [number, number] => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]) && p[1] > 0)
    .map((p) => [p[0], p[1]] as [number, number])
    .sort((a, b) => a[0] - b[0]);
  if (ok.length <= CHART_POINTS) return ok;
  const idx = thin(ok.map((_, i) => i), CHART_POINTS);
  return idx.map((i) => ok[i]);
}

/** Free coin card from one /coins/markets row and /coins/{id}/market_chart. */
export function coinCard(id: string, marketsRaw: unknown, chartRaw: unknown, range: ChartRange, endpoints: InfoCard["endpoints"], fetchedAt: string): InfoCard | null {
  const r = Array.isArray(marketsRaw) ? obj(marketsRaw.find((x) => obj(x).id === id)) : {};
  if (!str(r.id)) return null;
  const pts = cleanPoints(obj(chartRaw).prices);
  return {
    type: "coin",
    id,
    network: null,
    name: str(r.name) ?? id,
    symbol: (str(r.symbol) ?? "?").toUpperCase(),
    imageUrl: safeImage(str(r.image)),
    coingeckoId: id,
    priceUsd: num(r.current_price),
    change24h: num(r.price_change_percentage_24h_in_currency) ?? num(r.price_change_percentage_24h),
    changeNote: "24h",
    marketCapUsd: num(r.market_cap) || null, // CoinGecko sends 0 when it doesn't know the market cap
    fdvUsd: num(r.fully_diluted_valuation),
    volume24hUsd: num(r.total_volume),
    liquidityUsd: null,
    rank: num(r.market_cap_rank),
    high24hUsd: num(r.high_24h),
    low24hUsd: num(r.low_24h),
    chart: pts.length >= 2 ? { range, points: pts, note: "CoinGecko price, all markets" } : null,
    endpoints,
    fetchedAt,
  };
}

/** Free token card from /onchain tokens/{addr}, its pools and the deepest pool's candles. */
export function tokenCard(
  network: "solana" | "base" | "eth",
  address: string,
  tokenRaw: unknown,
  deepest: { name: string; change24h: number | null } | null,
  candles: { t: number; c: number }[],
  range: ChartRange,
  endpoints: InfoCard["endpoints"],
  fetchedAt: string,
): InfoCard {
  const t = obj(obj(obj(tokenRaw).data).attributes);
  return {
    type: "token",
    id: str(t.address) ?? address,
    network,
    name: str(t.name) ?? "Unknown token",
    symbol: str(t.symbol) ?? "?",
    imageUrl: safeImage(str(t.image_url)),
    coingeckoId: str(t.coingecko_coin_id),
    priceUsd: num(t.price_usd),
    change24h: deepest?.change24h ?? null,
    changeNote: deepest ? `24h, in its biggest pool (${deepest.name})` : "24h",
    marketCapUsd: num(t.market_cap_usd),
    fdvUsd: num(t.fdv_usd),
    volume24hUsd: num(obj(t.volume_usd).h24),
    liquidityUsd: num(t.total_reserve_in_usd),
    rank: null,
    high24hUsd: null,
    low24hUsd: null,
    chart: candles.length >= 2 ? { range, points: candles.map((k) => [k.t, k.c] as [number, number]), note: deepest ? `Price in the ${deepest.name} pool` : "Pool price" } : null,
    endpoints,
    fetchedAt,
  };
}

/* ---------------- coin Full check (paid) ---------------- */

export type CoinCheck = {
  id: string;
  name: string;
  symbol: string;
  rank: number | null;
  circulating: number | null;
  total: number | null;
  max: number | null;
  maxInfinite: boolean;
  athUsd: number | null;
  athDate: string | null;
  athChangePct: number | null;
  marketCapUsd: number | null;
  volume24hUsd: number | null;
  /** 24h volume as a % of market cap. */
  volToMcapPct: number | null;
  /** Different exchanges among the coin's first 100 markets (CoinGecko lists the biggest first). */
  exchanges: number | null;
  markets: number | null;
  categories: string[];
  homepage: string | null;
  genesisDate: string | null;
  /** Its Solana token address, when CoinGecko lists one (for the token check). */
  solanaAddress: string | null;
  flags: RiskFlag[];
  endpoints: { coin: string; tickers: string };
  fetchedAt: string;
};

export type CoinCheckResponse = { ok: true; result: CoinCheck } | { ok: false; error: string; reason: "invalid" | "not-found" | "rate-limit" | "upstream" };

/** Lines for the coin checklist. Facts and warning signs, never advice. */
export const COIN_RISK = { rankGood: 100, rankSmall: 1000, athBad: -90, athWarn: -50, volLow: 0.5, volHigh: 50, exchangesGood: 10, exchangesFew: 3 } as const;

export function coinCheck(id: string, coinRaw: unknown, tickersRaw: unknown, endpoints: CoinCheck["endpoints"], fetchedAt: string): CoinCheck | null {
  const c = obj(coinRaw);
  if (!str(c.id)) return null;
  const md = obj(c.market_data);
  const usd = (v: unknown) => num(obj(v).usd);
  const mcap = usd(md.market_cap) || null;
  const vol = usd(md.total_volume);
  const tickers = obj(tickersRaw).tickers;
  const list = Array.isArray(tickers) ? tickers : null;
  const exchanges = list ? new Set(list.map((t) => str(obj(obj(t).market).identifier)).filter(Boolean)).size : null;
  const home = Array.isArray(obj(c.links).homepage) ? (obj(c.links).homepage as unknown[]).find((u) => typeof u === "string" && /^https:\/\//.test(u)) : null;
  const sol = str(obj(c.platforms).solana);
  const r: Omit<CoinCheck, "flags"> = {
    id,
    name: str(c.name) ?? id,
    symbol: (str(c.symbol) ?? "?").toUpperCase(),
    rank: num(c.market_cap_rank) ?? num(md.market_cap_rank),
    circulating: num(md.circulating_supply),
    total: num(md.total_supply),
    max: num(md.max_supply),
    maxInfinite: md.max_supply_infinite === true,
    athUsd: usd(md.ath),
    athDate: str(obj(md.ath_date).usd),
    athChangePct: usd(md.ath_change_percentage),
    marketCapUsd: mcap,
    volume24hUsd: vol,
    volToMcapPct: mcap && vol !== null ? (vol / mcap) * 100 : null,
    exchanges,
    markets: list ? list.length : null,
    categories: Array.isArray(c.categories) ? (c.categories as unknown[]).filter((x): x is string => typeof x === "string" && x.length > 0).slice(0, 6) : [],
    homepage: (home as string | undefined) ?? null,
    genesisDate: str(c.genesis_date),
    solanaAddress: sol,
    endpoints,
    fetchedAt,
  };
  return { ...r, flags: coinFlags(r) };
}

const big = (v: number) => (v >= 1e9 ? `${(v / 1e9).toFixed(2)} billion` : v >= 1e6 ? `${(v / 1e6).toFixed(1)} million` : Math.round(v).toLocaleString("en-US"));

export function coinFlags(r: Pick<CoinCheck, "rank" | "max" | "maxInfinite" | "athChangePct" | "volToMcapPct" | "exchanges" | "solanaAddress">): RiskFlag[] {
  const out: RiskFlag[] = [];
  out.push(
    r.max !== null
      ? { id: "supply", level: "good", title: "Supply has a limit", detail: `No more than ${big(r.max)} can ever exist.` }
      : r.maxInfinite
        ? { id: "supply", level: "warn", title: "No supply limit", detail: "New coins keep being made, so each one can be worth a smaller share over time." }
        : { id: "supply", level: "unknown", title: "Supply limit: not available", detail: "CoinGecko doesn't list a maximum supply." },
  );
  out.push({
    id: "freeze",
    level: "unknown",
    title: "Freezing wallets: not available",
    detail: r.solanaAddress ? "This is a token-level check. Paste its Solana address to run the token check." : "This is a token-level check and doesn't apply to a whole coin.",
  });
  const rk = r.rank;
  out.push(
    rk === null
      ? { id: "rank", level: "unknown", title: "Rank: not available", detail: "CoinGecko hasn't ranked it by size." }
      : rk <= COIN_RISK.rankGood
        ? { id: "rank", level: "good", title: `Rank #${rk}`, detail: "One of the 100 biggest coins by market cap." }
        : rk <= COIN_RISK.rankSmall
          ? { id: "rank", level: "warn", title: `Rank #${rk}`, detail: "A smaller coin: prices of small coins tend to swing more." }
          : { id: "rank", level: "bad", title: `Rank #${rk}`, detail: "A very small coin by market cap." },
  );
  const ath = r.athChangePct;
  out.push(
    ath === null
      ? { id: "ath", level: "unknown", title: "All-time high: not available", detail: "CoinGecko has no record high for it." }
      : ath <= COIN_RISK.athBad
        ? { id: "ath", level: "bad", title: `${Math.round(Math.abs(ath))}% below its highest price`, detail: "It has lost most of its value since its peak." }
        : ath <= COIN_RISK.athWarn
          ? { id: "ath", level: "warn", title: `${Math.round(Math.abs(ath))}% below its highest price`, detail: "Well under its peak." }
          : { id: "ath", level: "good", title: `${Math.round(Math.abs(ath))}% below its highest price`, detail: "Fairly close to its peak." },
  );
  const v = r.volToMcapPct;
  out.push(
    v === null
      ? { id: "trading", level: "unknown", title: "Trading vs size: not available", detail: "Market cap or volume is missing." }
      : v < COIN_RISK.volLow
        ? { id: "trading", level: "warn", title: `Traded ${v.toFixed(2)}% of its size today`, detail: "Very little trading for its size: big sales can move the price." }
        : v > COIN_RISK.volHigh
          ? { id: "trading", level: "warn", title: `Traded ${Math.round(v)}% of its size today`, detail: "Unusually heavy trading. Some of it may not be real buyers and sellers." }
          : { id: "trading", level: "good", title: `Traded ${v.toFixed(1)}% of its size today`, detail: "A normal amount of trading for its size." },
  );
  const ex = r.exchanges;
  out.push(
    ex === null
      ? { id: "exchanges", level: "unknown", title: "Exchanges: not available", detail: "CoinGecko returned no markets." }
      : ex >= COIN_RISK.exchangesGood
        ? { id: "exchanges", level: "good", title: `Traded on ${ex} exchanges`, detail: "Widely available, counted from its 100 biggest markets." }
        : ex >= COIN_RISK.exchangesFew
          ? { id: "exchanges", level: "warn", title: `Traded on ${ex} exchanges`, detail: "Only a handful of places trade it." }
          : { id: "exchanges", level: "bad", title: `Traded on ${ex} exchange${ex === 1 ? "" : "s"}`, detail: "Very few places trade it." },
  );
  return out;
}
