// Arnold's billboard: live prices from CoinGecko with one plain line per coin.
// Arnold describes the number; he never predicts or tells anyone to buy or sell.
import { fmtPct, fmtPrice } from "./candles.ts";

export const BILLBOARD_COINS = ["bitcoin", "ethereum", "solana", "usd-coin"] as const;
const STABLE = new Set(["usd-coin", "tether"]);

export type BillboardRow = { id: string; symbol: string; name: string; current_price: number; price_change_percentage_24h: number | null };
export type BillboardItem = { id: string; symbol: string; name: string; price: string; change: string | null; dir: "up" | "down" | "flat"; line: string };
export type Billboard = { items: BillboardItem[]; fetchedAt: string; source: "CoinGecko" };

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
