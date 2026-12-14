// Arnold's big market screen: the contract-address (CA) scanner (owner 2026-12-14).
// An islander pays SCAN_PRICE $TOPIA, pastes a token's address and gets live CoinGecko onchain
// (GeckoTerminal) facts plus a plain-words risk checklist. Facts only: never buy/sell, never a forecast.
// Pure: no fetching here, so the rules are easy to test (tests/scanner.test.ts).
// Field names verified against live /onchain responses on 2026-12-14.
import type { TopiaState } from "../topia.ts";

/** What one scan costs. In-game $TOPIA only. */
export const SCAN_PRICE = 20;

export type ScanNetwork = "solana" | "base" | "eth";
export const NETWORKS: { id: ScanNetwork; label: string; kind: "solana" | "evm" }[] = [
  { id: "solana", label: "Solana", kind: "solana" },
  { id: "base", label: "Base", kind: "evm" },
  { id: "eth", label: "Ethereum", kind: "evm" },
];
export const isNetwork = (v: unknown): v is ScanNetwork => v === "solana" || v === "base" || v === "eth";

const SOLANA_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/; // base58: no 0, O, I or l
const EVM_RE = /^0x[0-9a-fA-F]{40}$/;

/** Which kind of address this looks like, or null when it is neither. */
export function addressKind(raw: string): "solana" | "evm" | null {
  const a = raw.trim();
  if (EVM_RE.test(a)) return "evm";
  if (SOLANA_RE.test(a)) return "solana";
  return null;
}

export type AddressCheck = { ok: true; address: string; network: ScanNetwork } | { ok: false; error: string };

/** Checks the pasted text before anything is sent to CoinGecko. Plain-words errors for beginners. */
export function checkAddress(raw: string, network: ScanNetwork): AddressCheck {
  const a = (raw ?? "").trim();
  if (!a) return { ok: false, error: "Paste a token's contract address first." };
  const kind = addressKind(a);
  if (!kind) {
    return {
      ok: false,
      error: a.startsWith("0x")
        ? "That doesn't look like a full address. Base and Ethereum addresses are 0x and then 40 letters and numbers."
        : "That doesn't look like a token address. Solana addresses are 32 to 44 letters and numbers.",
    };
  }
  const want = NETWORKS.find((n) => n.id === network)!.kind;
  if (kind !== want) {
    return {
      ok: false,
      error: kind === "evm" ? "That's a 0x address, which belongs to Base or Ethereum, not Solana. Pick Base or Ethereum." : "That's a Solana address. Pick Solana.",
    };
  }
  // EVM addresses are case-insensitive; Solana ones are not.
  return { ok: true, address: kind === "evm" ? a.toLowerCase() : a, network };
}

/* ---------------- the result ---------------- */

export type FlagLevel = "good" | "warn" | "bad" | "unknown";
export type RiskFlag = { id: "mint" | "freeze" | "liquidity" | "holders" | "age" | "score" | "honeypot" | "supply" | "rank" | "ath" | "trading" | "exchanges"; level: FlagLevel; title: string; detail: string };

export type ScanPool = { address: string; name: string; dex: string; liquidityUsd: number | null; volume24hUsd: number | null; createdAt: string | null };
export type ScanCandle = { t: number; c: number };

export type ScanResult = {
  network: ScanNetwork;
  address: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
  coingeckoId: string | null;
  priceUsd: number | null;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  fdvUsd: number | null;
  marketCapUsd: number | null;
  holders: number | null;
  top10Pct: number | null;
  /** How the supply is split between the biggest wallets and everyone else (CoinGecko's holder buckets). */
  holderSplit: { label: string; pct: number }[];
  /** Share held by the creator's wallet, when CoinGecko knows it. */
  devHoldingPct: number | null;
  /** GeckoTerminal marked the token's info as verified. */
  verified: boolean | null;
  website: string | null;
  twitter: string | null;
  gtScore: number | null;
  mintAuthority: "yes" | "no" | null;
  freezeAuthority: "yes" | "no" | null;
  honeypot: "yes" | "no" | null;
  /** When the token's oldest listed pool opened (how long it has traded). */
  firstPoolAt: string | null;
  pools: ScanPool[];
  chart: { pool: string; poolName: string; timeframe: "day" | "hour"; candles: ScanCandle[] } | null;
  flags: RiskFlag[];
  /** The CoinGecko endpoint behind each part, for tap-to-source. */
  endpoints: { token: string; info: string; pools: string; chart: string | null };
  fetchedAt: string;
};

export type ScanResponse = { ok: true; result: ScanResult } | { ok: false; error: string; reason: "invalid" | "not-found" | "rate-limit" | "upstream" };

/* ---------------- parsing CoinGecko onchain responses ---------------- */

const num = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : null;
};
const str = (v: unknown): string | null => (typeof v === "string" && v.length ? v : null);
/** "yes"/"no" (Solana) or true/false; anything else (null on EVM, "unknown") is not available. */
const yesNo = (v: unknown): "yes" | "no" | null => (v === "yes" || v === true ? "yes" : v === "no" || v === false ? "no" : null);

type Raw = { data?: unknown };
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const attrs = (r: Raw | null): Obj => obj(obj(r?.data).attributes);

/** One pool from /tokens/{addr}/pools. */
function toScanPool(p: unknown): ScanPool | null {
  const o = obj(p);
  const a = obj(o.attributes);
  const address = str(a.address);
  if (!address) return null;
  const dex = str(obj(obj(obj(o.relationships).dex).data).id) ?? "";
  return { address, name: str(a.name) ?? "", dex, liquidityUsd: num(a.reserve_in_usd), volume24hUsd: num(obj(a.volume_usd).h24), createdAt: str(a.pool_created_at) };
}

/** Candles from /pools/{pool}/ohlcv/{tf}: rows of [time, open, high, low, close, volume], newest first. Oldest first out. */
export function toCandles(raw: Raw | null): ScanCandle[] {
  const list = attrs(raw).ohlcv_list;
  if (!Array.isArray(list)) return [];
  const out: ScanCandle[] = [];
  for (const row of list) {
    if (!Array.isArray(row)) continue;
    const t = num(row[0]);
    const c = num(row[4]);
    if (t !== null && c !== null && c > 0) out.push({ t: t * 1000, c });
  }
  return out.sort((a, b) => a.t - b.t);
}

export type RawScan = { token: Raw; info: Raw | null; pools: Raw | null; ohlcv: Raw | null; chartPool: ScanPool | null; timeframe: "day" | "hour" };

/** Sorted deepest first; the chart uses the deepest pool. */
export function parsePools(raw: Raw | null): ScanPool[] {
  const d = raw?.data;
  if (!Array.isArray(d)) return [];
  return d
    .map(toScanPool)
    .filter((p): p is ScanPool => !!p)
    .sort((a, b) => (b.liquidityUsd ?? -1) - (a.liquidityUsd ?? -1));
}

/** Oldest pool opening time, or null. */
export function firstPoolAt(pools: ScanPool[]): string | null {
  const times = pools.map((p) => (p.createdAt ? Date.parse(p.createdAt) : NaN)).filter(Number.isFinite);
  return times.length ? new Date(Math.min(...times)).toISOString() : null;
}

/** Day candles for tokens older than a week, hour candles for newer ones (a 3-day-old token has 3 day candles). */
export const timeframeFor = (firstPool: string | null, now: number): "day" | "hour" =>
  firstPool && now - Date.parse(firstPool) >= 7 * DAY ? "day" : "hour";

const DAY = 86_400_000;

export function buildResult(network: ScanNetwork, address: string, raw: RawScan, endpoints: ScanResult["endpoints"], fetchedAt: string, now: number): ScanResult {
  const t = attrs(raw.token);
  const i = attrs(raw.info);
  const holders = obj(i.holders);
  const dist = obj(holders.distribution_percentage);
  const pools = parsePools(raw.pools);
  const first = firstPoolAt(pools);
  const candles = toCandles(raw.ohlcv);
  const r: Omit<ScanResult, "flags"> = {
    network,
    address: str(t.address) ?? address,
    name: str(t.name) ?? "Unknown token",
    symbol: str(t.symbol) ?? "?",
    imageUrl: safeImage(str(t.image_url) ?? str(i.image_url)),
    coingeckoId: str(t.coingecko_coin_id),
    priceUsd: num(t.price_usd),
    liquidityUsd: num(t.total_reserve_in_usd),
    volume24hUsd: num(obj(t.volume_usd).h24),
    fdvUsd: num(t.fdv_usd),
    marketCapUsd: num(t.market_cap_usd),
    holders: num(holders.count),
    top10Pct: num(dist.top_10),
    holderSplit: holderSplit(dist),
    devHoldingPct: num(i.developer_holding_percentage),
    verified: typeof i.gt_verified === "boolean" ? i.gt_verified : null,
    website: httpsUrl(Array.isArray(i.websites) ? i.websites[0] : null),
    twitter: typeof i.twitter_handle === "string" && /^[A-Za-z0-9_]{1,15}$/.test(i.twitter_handle) ? i.twitter_handle : null,
    gtScore: num(i.gt_score),
    mintAuthority: network === "solana" ? yesNo(i.mint_authority) : null,
    freezeAuthority: network === "solana" ? yesNo(i.freeze_authority) : null,
    honeypot: yesNo(i.is_honeypot),
    firstPoolAt: first,
    pools: pools.slice(0, 3),
    chart: raw.chartPool && candles.length >= 2 ? { pool: raw.chartPool.address, poolName: raw.chartPool.name, timeframe: raw.timeframe, candles } : null,
    endpoints,
    fetchedAt,
  };
  return { ...r, flags: riskFlags(r, now) };
}

/** CoinGecko's holder buckets ("top_10", "11_20", "rest"…) in order, as readable labels. */
export function holderSplit(dist: Record<string, unknown>): { label: string; pct: number }[] {
  const out: { label: string; pct: number; order: number }[] = [];
  for (const [k, v] of Object.entries(dist)) {
    const pct = num(v);
    if (pct === null) continue;
    if (k === "top_10") out.push({ label: "Top 10 wallets", pct, order: 0 });
    else if (k === "rest") out.push({ label: "Everyone else", pct, order: 999 });
    else {
      const m = /^(\d+)_(\d+)$/.exec(k);
      if (m) out.push({ label: `Wallets ${m[1]}–${m[2]}`, pct, order: Number(m[1]) });
    }
  }
  return out.sort((a, b) => a.order - b.order).map(({ label, pct }) => ({ label, pct }));
}

function httpsUrl(u: unknown): string | null {
  if (typeof u !== "string") return null;
  try {
    return new URL(u).protocol === "https:" ? u : null;
  } catch {
    return null;
  }
}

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

/* ---------------- risk checklist ---------------- */

/** Where the lines sit. Tuned here; facts and warning signs only, never advice. */
export const RISK = {
  lowLiquidityUsd: 50_000,
  thinLiquidityUsd: 250_000,
  top10Warn: 30,
  top10Bad: 50,
  newDays: 7,
  youngDays: 30,
  scoreGood: 70,
  scoreWarn: 40,
} as const;

export function riskFlags(r: Pick<ScanResult, "network" | "mintAuthority" | "freezeAuthority" | "liquidityUsd" | "top10Pct" | "firstPoolAt" | "gtScore" | "honeypot">, now: number): RiskFlag[] {
  const out: RiskFlag[] = [];
  const evm = r.network !== "solana";

  out.push(
    r.mintAuthority === "no"
      ? { id: "mint", level: "good", title: "No one can print more", detail: "The creator can't make new tokens anymore." }
      : r.mintAuthority === "yes"
        ? { id: "mint", level: "bad", title: "The creator can still print more", detail: "New tokens can be made at any time, which can water down everyone's share." }
        : { id: "mint", level: "unknown", title: "Printing more: not available", detail: evm ? "CoinGecko doesn't report this for Base or Ethereum tokens." : "CoinGecko has no answer for this token." },
  );

  out.push(
    r.freezeAuthority === "no"
      ? { id: "freeze", level: "good", title: "No one can freeze wallets", detail: "The creator can't lock your tokens in your wallet." }
      : r.freezeAuthority === "yes"
        ? { id: "freeze", level: "bad", title: "The creator can freeze wallets", detail: "Someone can lock holders' tokens so they can't move them." }
        : { id: "freeze", level: "unknown", title: "Freezing wallets: not available", detail: evm ? "CoinGecko doesn't report this for Base or Ethereum tokens." : "CoinGecko has no answer for this token." },
  );

  if (r.honeypot === "yes") out.push({ id: "honeypot", level: "bad", title: "Flagged as a honeypot", detail: "CoinGecko's check says holders may be blocked from selling." });
  else if (r.honeypot === "no") out.push({ id: "honeypot", level: "good", title: "Not flagged as a honeypot", detail: "CoinGecko's check found nothing blocking sales." });

  const liq = r.liquidityUsd;
  out.push(
    liq === null
      ? { id: "liquidity", level: "unknown", title: "Liquidity: not available", detail: "No pool money was reported." }
      : liq < RISK.lowLiquidityUsd
        ? { id: "liquidity", level: "bad", title: "Very little money in the pools", detail: `Under ${usdShort(RISK.lowLiquidityUsd)}: one big sale can move the price a lot.` }
        : liq < RISK.thinLiquidityUsd
          ? { id: "liquidity", level: "warn", title: "Thin pools", detail: `Under ${usdShort(RISK.thinLiquidityUsd)}: big trades can still swing the price.` }
          : { id: "liquidity", level: "good", title: "Deep pools", detail: `Over ${usdShort(RISK.thinLiquidityUsd)} in its pools, so trades move the price less.` },
  );

  const top = r.top10Pct;
  out.push(
    top === null
      ? { id: "holders", level: "unknown", title: "Top 10 wallets: not available", detail: "CoinGecko has no holder split for this token." }
      : top >= RISK.top10Bad
        ? { id: "holders", level: "bad", title: `Top 10 wallets hold ${pct(top)}`, detail: "A few wallets own most of it. If they sell, the price can drop hard. (Some may be team or exchange wallets.)" }
        : top >= RISK.top10Warn
          ? { id: "holders", level: "warn", title: `Top 10 wallets hold ${pct(top)}`, detail: "A big share sits with a few wallets." }
          : { id: "holders", level: "good", title: `Top 10 wallets hold ${pct(top)}`, detail: "Ownership is spread out." },
  );

  const days = r.firstPoolAt ? (now - Date.parse(r.firstPoolAt)) / DAY : null;
  out.push(
    days === null || !Number.isFinite(days)
      ? { id: "age", level: "unknown", title: "Age: not available", detail: "No pool start date was reported." }
      : days < RISK.newDays
        ? { id: "age", level: "bad", title: `Brand new: trading for ${ageText(days)}`, detail: "Most tokens this young have no track record yet." }
        : days < RISK.youngDays
          ? { id: "age", level: "warn", title: `Young: trading for ${ageText(days)}`, detail: "Still a short track record." }
          : { id: "age", level: "good", title: `Trading for ${ageText(days)}`, detail: "It has a longer track record." },
  );

  const s = r.gtScore;
  out.push(
    s === null
      ? { id: "score", level: "unknown", title: "GT Score: not available", detail: "GeckoTerminal hasn't scored this token." }
      : s >= RISK.scoreGood
        ? { id: "score", level: "good", title: `GT Score ${Math.round(s)} / 100`, detail: "GeckoTerminal's trust score (pools, trades, holders, info) is high." }
        : s >= RISK.scoreWarn
          ? { id: "score", level: "warn", title: `GT Score ${Math.round(s)} / 100`, detail: "GeckoTerminal's trust score is middling." }
          : { id: "score", level: "bad", title: `GT Score ${Math.round(s)} / 100`, detail: "GeckoTerminal's trust score is low." },
  );
  return out;
}

export const pct = (v: number) => `${v >= 10 ? Math.round(v) : v.toFixed(1)}%`;

export function ageText(days: number): string {
  if (days < 1) {
    const h = Math.max(1, Math.round(days * 24));
    return `${h} hour${h === 1 ? "" : "s"}`;
  }
  if (days < 60) {
    const d = Math.floor(days);
    return `${d} day${d === 1 ? "" : "s"}`;
  }
  if (days < 730) return `${Math.floor(days / 30.4)} months`;
  return `${(days / 365).toFixed(1)} years`;
}

/** "$1.2M", "$48k", "$950". */
export function usdShort(v: number): string {
  const a = Math.abs(v);
  if (a >= 1e9) return `$${(v / 1e9).toFixed(a >= 1e10 ? 0 : 1)}B`;
  if (a >= 1e6) return `$${(v / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M`;
  if (a >= 1e3) return `$${(v / 1e3).toFixed(a >= 1e4 ? 0 : 1)}k`;
  return `$${Math.round(v)}`;
}

/** A token price, readable at any size: $64,210 · $1.23 · $0.004512 · $0.00000123. */
export function usdPrice(v: number): string {
  if (v >= 1000) return `$${Math.round(v).toLocaleString("en-US")}`;
  if (v >= 1) return `$${v.toFixed(2)}`;
  if (v <= 0) return "$0";
  const digits = Math.min(12, Math.max(4, -Math.floor(Math.log10(v)) + 3));
  return `$${v.toFixed(digits).replace(/0+$/, "")}`;
}

/* ---------------- paying ---------------- */

/** Takes SCAN_PRICE from the balance. Fails (no change) when the balance is short. */
export function chargeScan(t: TopiaState, price = SCAN_PRICE): { state: TopiaState; ok: boolean } {
  if (price < 0 || t.balance < price) return { state: t, ok: false };
  return { state: { ...t, balance: t.balance - price }, ok: true };
}

export type ScanOutcome<T = ScanResult> = { kind: "ok"; result: T; charged: number } | { kind: "error"; message: string; reason: string } | { kind: "broke" };
type CheckResponse<T> = { ok: true; result: T } | { ok: false; error: string; reason: string };

/**
 * The pay rule (owner 2026-12-14): look up first, charge only after a lookup that found the token.
 * "Not found", a bad address or a CoinGecko error costs nothing. `charge` is called at most once.
 */
export async function scanThenCharge<T = ScanResult>(run: () => Promise<CheckResponse<T>>, charge: () => boolean, price = SCAN_PRICE): Promise<ScanOutcome<T>> {
  let res: CheckResponse<T>;
  try {
    res = await run();
  } catch {
    return { kind: "error", message: "Arnold's screen lost the signal. Nothing was charged. Try again in a moment.", reason: "upstream" };
  }
  if (!res.ok) return { kind: "error", message: `${res.error} Nothing was charged.`, reason: res.reason };
  if (!charge()) return { kind: "broke" };
  return { kind: "ok", result: res.result, charged: price };
}

/** Wording guard for tests: the scanner never tells anyone to buy or sell, or what a price will do. */
export const ADVICE_WORDS = /\b(buy|sell now|should sell|moon|pump it|will (go|rise|fall|drop)|price target|guaranteed|safe to)\b/i;
