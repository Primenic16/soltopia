// Arnold's billboard: live prices from CoinGecko with one plain line per coin.
// Arnold describes the number; he never predicts or tells anyone to buy or sell.
import { fmtPct, fmtPrice } from "./candles.ts";

export const BILLBOARD_COINS = ["bitcoin", "ethereum", "solana", "usd-coin"] as const;
const STABLE = new Set(["usd-coin", "tether", "dai", "usds", "ethena-usde", "first-digital-usd"]);

export type BillboardRow = { id: string; symbol: string; name: string; current_price: number; price_change_percentage_24h: number | null };
export type BillboardItem = { id: string; symbol: string; name: string; price: string; change: string | null; dir: "up" | "down" | "flat"; line: string };
/** The whole market (CoinGecko /global), for the strip at the top of Home. null when /global didn't answer. */
export type MarketPulse = { cap: string; capChange: string | null; capDir: "up" | "down" | "flat"; capChangePct: number | null; btcDominance: string | null; fearGreed?: { value: number; label: string } | null };
/** A market stall on Home: one of the owner's featured coins (CoinGecko /coins/markets). */
export type Stall = { id: string; symbol: string; name: string; image: string | null; price: string; cap: string; change: string | null; dir: "up" | "down" | "flat"; rank: number | null };
export type StallRow = { id: string; symbol: string; name: string; image?: string | null; current_price: number; market_cap: number; price_change_percentage_24h: number | null; market_cap_rank: number | null };
export type Billboard = {
  items: BillboardItem[];
  fetchedAt: string;
  source: "CoinGecko";
  market?: MarketPulse | null;
  /** When /global was fetched (it has its own cache). */
  marketAt?: string | null;
  stalls?: Stall[] | null;
  stallsAt?: string | null;
};

/** Only https images from CoinGecko's own image hosts; anything else shows the coin's letters instead. */
export function safeCoinImage(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && /(^|\.)coingecko\.com$/.test(u.hostname) ? u.href : null;
  } catch {
    return null;
  }
}

/** The featured coins as stalls, in the given order. Rows with a broken price are left out, not patched. */
export function buildStalls(rows: StallRow[], order: readonly string[]): Stall[] {
  const at = new Map(order.map((id, i) => [id, i]));
  return rows
    .filter((r) => at.has(r.id) && Number.isFinite(r.current_price) && r.current_price > 0)
    .sort((a, b) => at.get(a.id)! - at.get(b.id)!)
    .map((r) => {
      const c = r.price_change_percentage_24h;
      const ok = c !== null && Number.isFinite(c);
      return {
        id: r.id,
        symbol: r.symbol.toUpperCase(),
        name: r.name,
        image: safeCoinImage(r.image)?.replace("/large/", "/small/") ?? null, // 64 px is plenty for a stall
        price: "$" + (STABLE.has(r.id) ? r.current_price.toFixed(4) : fmtPrice(r.current_price)),
        cap: Number.isFinite(r.market_cap) && r.market_cap > 0 ? fmtCap(r.market_cap) : "–",
        change: ok ? fmtPct(c!) : null,
        dir: dirOf(ok ? c : null),
        rank: r.market_cap_rank,
      };
    });
}

/** $3.21T / $845.2B: total market cap in a few characters. */
export function fmtCap(usd: number): string {
  if (usd >= 1e12) return `$${(usd / 1e12).toFixed(2)}T`;
  if (usd >= 1e9) return `$${(usd / 1e9).toFixed(1)}B`;
  return `$${Math.round(usd / 1e6)}M`;
}

const dirOf = (c: number | null): "up" | "down" | "flat" => (c === null || !Number.isFinite(c) || Math.abs(c) < 0.05 ? "flat" : c > 0 ? "up" : "down");

/** Trims CoinGecko /global to the strip. Missing or broken numbers give null, never a stand-in. */
/** CoinGecko's sentiment id ("extreme_fear") as words ("Extreme fear"). */
export const fgLabel = (s: string) => (s ? s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) : "");

export function buildPulse(g: { totalMarketCapUsd: number; btcDominance: number; change24h: number | null; fearGreed?: { value: number; sentiment: string } | null } | null): MarketPulse | null {
  if (!g || !Number.isFinite(g.totalMarketCapUsd) || g.totalMarketCapUsd <= 0) return null;
  const c = g.change24h !== null && Number.isFinite(g.change24h) ? g.change24h : null;
  return { cap: fmtCap(g.totalMarketCapUsd), capChange: c === null ? null : fmtPct(c), capDir: dirOf(c), capChangePct: c, btcDominance: Number.isFinite(g.btcDominance) ? `${g.btcDominance.toFixed(1)}%` : null, fearGreed: g.fearGreed ? { value: g.fearGreed.value, label: fgLabel(g.fearGreed.sentiment) } : null };
}

/** Arnold's one-line reading of a coin's last 24 hours. Descriptive only. */
export function arnoldLine(r: BillboardRow): string {
  if (STABLE.has(r.id)) {
    const cents = Math.abs(r.current_price - 1) * 100;
    return cents <= 0.5 ? "Holding its $1 peg, as a stablecoin should." : `${cents.toFixed(1)} cents off its $1 peg. Worth a closer look.`;
  }
  const c = r.price_change_percentage_24h;
  if (c === null || !Number.isFinite(c)) return "No 24-hour change reported right now.";
  const a = Math.abs(c);
  if (a < 1) return "A quiet day: under 1% either way.";
  if (a < 5) return `A normal day for crypto: ${fmtPct(c)} in 24 hours.`;
  return `A big move: ${fmtPct(c)} in 24 hours. Big moves happen both ways.`;
}

export function buildBillboard(rows: BillboardRow[], fetchedAt: string): Billboard {
  const order = new Map<string, number>(BILLBOARD_COINS.map((id, i) => [id, i]));
  const items = rows
    .filter((r) => order.has(r.id) && Number.isFinite(r.current_price))
    .sort((a, b) => order.get(a.id)! - order.get(b.id)!)
    .map((r) => {
      const c = r.price_change_percentage_24h;
      const ok = c !== null && Number.isFinite(c);
      const dir: BillboardItem["dir"] = !ok || Math.abs(c!) < 0.05 ? "flat" : c! > 0 ? "up" : "down";
      return { id: r.id, symbol: r.symbol.toUpperCase(), name: r.name, price: "$" + (STABLE.has(r.id) ? r.current_price.toFixed(4) : fmtPrice(r.current_price)), change: ok ? fmtPct(c!) : null, dir, line: arnoldLine(r) };
    });
  return { items, fetchedAt, source: "CoinGecko" };
}

export { ago } from "./source.ts";
