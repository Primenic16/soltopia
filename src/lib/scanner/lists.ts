// The two free lists under Arnold's Big Screen (owner 2026-12-14): "Most traded today" (Solana tokens by
// 24h volume) and "Biggest price rises today" (largest 24h % change). Pure: rows come from CoinGecko
// onchain pool lists (megafilter, or the pool lists as a fallback); tests in tests/scannerLists.test.ts.
// Facts only: no "pumping", no "buy". A floor keeps out pools too small to mean anything.
import { RISK } from "./scan.ts";

export type ListKind = "volume" | "gainers";

export type ListRow = {
  address: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
  priceUsd: number | null;
  change24h: number | null;
  volume24hUsd: number | null;
  liquidityUsd: number | null;
  poolName: string;
  poolCreatedAt: string | null;
};

export type ListChip = { id: "new" | "thin" | "low"; level: "bad" | "warn"; label: string };

export type MarketList = { kind: ListKind; rows: ListRow[]; endpoint: string; fetchedAt: string };

/** Minimums a pool must meet to be listed (owner 2026-12-14: "so it isn't pure dust or scams"). */
export const FLOORS: Record<ListKind, { liquidityUsd: number; volume24hUsd: number }> = {
  volume: { liquidityUsd: 50_000, volume24hUsd: 0 },
  gainers: { liquidityUsd: 50_000, volume24hUsd: 100_000 },
};
/** No Solana pool holds this much; a bigger number is a broken data point, not a fact to show. */
export const MAX_SANE_LIQUIDITY = 10e9;
export const LIST_SIZE = 8;

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const num = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : null;
};
const str = (v: unknown): string | null => (typeof v === "string" && v.length ? v : null);
const relId = (p: Obj, rel: string) => str(obj(obj(obj(p.relationships)[rel]).data).id);

/** Only https images from CoinGecko's or GeckoTerminal's own hosts. */
function safeImage(u: string | null): string | null {
  if (!u) return null;
  try {
    const url = new URL(u);
    return url.protocol === "https:" && /(^|\.)(coingecko\.com|geckoterminal\.com)$/.test(url.hostname) ? u : null;
  } catch {
    return null;
  }
}

/** Rows from a pool list response ({ data: pools[], included: tokens[] }). The base token is the one listed. */
export function parsePoolList(raw: unknown): ListRow[] {
  const r = obj(raw);
  const tokens = new Map<string, Obj>();
  if (Array.isArray(r.included)) for (const t of r.included) if (str(obj(t).id)) tokens.set(str(obj(t).id)!, obj(obj(t).attributes));
  if (!Array.isArray(r.data)) return [];
  const out: ListRow[] = [];
  for (const raw of r.data) {
    const p = obj(raw);
    const a = obj(p.attributes);
    const baseId = relId(p, "base_token");
    if (!baseId) continue;
    const t = tokens.get(baseId) ?? {};
    const address = str(t.address) ?? baseId.replace(/^solana_/, "");
    const poolName = str(a.name) ?? "";
    out.push({
      address,
      name: str(t.name) ?? poolName.split(" / ")[0] ?? "Unknown",
      symbol: str(t.symbol) ?? poolName.split(" / ")[0] ?? "?",
      imageUrl: safeImage(str(t.image_url)),
      priceUsd: num(a.base_token_price_usd),
      change24h: num(obj(a.price_change_percentage).h24),
      volume24hUsd: num(obj(a.volume_usd).h24),
      liquidityUsd: num(a.reserve_in_usd),
      poolName,
      poolCreatedAt: str(a.pool_created_at),
    });
  }
  return out;
}

/** Keeps rows that meet the floor and have believable numbers. Missing liquidity or volume can't prove the floor, so it's out. */
export function passesFloor(row: ListRow, kind: ListKind): boolean {
  const f = FLOORS[kind];
  if (row.liquidityUsd === null || row.liquidityUsd < f.liquidityUsd || row.liquidityUsd > MAX_SANE_LIQUIDITY) return false;
  if (row.volume24hUsd === null || row.volume24hUsd < f.volume24hUsd) return false;
  if (kind === "gainers" && (row.change24h === null || row.change24h <= 0)) return false;
  return true;
}

/** One row per token: the first one in list order wins (the busiest or biggest-rise pool). */
export function dedupe(rows: ListRow[]): ListRow[] {
  const seen = new Set<string>();
  return rows.filter((r) => (seen.has(r.address) ? false : (seen.add(r.address), true)));
}

const key = (kind: ListKind) => (r: ListRow) => (kind === "volume" ? r.volume24hUsd : r.change24h) ?? -Infinity;

/** Floor, sort (biggest first), de-duplicate, trim. Works on any mix of pool lists. */
export function buildList(rows: ListRow[], kind: ListKind, size = LIST_SIZE): ListRow[] {
  const k = key(kind);
  return dedupe(rows.filter((r) => passesFloor(r, kind)).sort((a, b) => k(b) - k(a))).slice(0, size);
}

/** Small warning chips from the scanner's own risk lines. Pool age stands in for token age here. */
export function rowChips(r: ListRow, now: number): ListChip[] {
  const out: ListChip[] = [];
  const days = r.poolCreatedAt ? (now - Date.parse(r.poolCreatedAt)) / 86_400_000 : null;
  if (days !== null && Number.isFinite(days) && days < RISK.newDays) out.push({ id: "new", level: "bad", label: "Brand new" });
  if (r.liquidityUsd !== null && r.liquidityUsd < RISK.lowLiquidityUsd) out.push({ id: "low", level: "bad", label: "Low liquidity" });
  else if (r.liquidityUsd !== null && r.liquidityUsd < RISK.thinLiquidityUsd) out.push({ id: "thin", level: "warn", label: "Thin pool" });
  return out;
}

/** "+12.4%", "+1,234%", "−8.1%". */
export function pctChange(v: number): string {
  const a = Math.abs(v);
  const s = a < 0.05 ? "" : v > 0 ? "+" : "−";
  return `${s}${a >= 100 ? Math.round(a).toLocaleString("en-US") : a.toFixed(1)}%`;
}
