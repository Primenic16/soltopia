// Arnold's Desk, coin of the shift: three coins a day, one per 8-hour UTC shift
// (00:00, 08:00, 16:00), rotating high cap → mid cap → low cap. Picked from
// CoinGecko's market-cap ranking; stablecoins, wrapped/staked copies and
// asset-backed tokens are skipped. The story only uses CoinGecko's own
// description and data: nothing is invented, and with no description we use
// data only. Pure functions; the fetching lives in data.ts.
import { preferFeatured } from "./featured.ts";
import type { ChoiceStep, DataSource, FillStep, QuestionStep } from "../lesson/types.ts";
import { fmtPct, fmtPrice } from "./candles.ts";
import { seeded } from "./rival.ts";
import { isCopy, isStable } from "./rivalPool.ts";

export type CapBand = "high" | "mid" | "low";
export const BANDS: Record<CapBand, { from: number; to: number; label: string }> = {
  high: { from: 1, to: 20, label: "High cap (rank 1–20)" },
  mid: { from: 21, to: 150, label: "Mid cap (rank 21–150)" },
  low: { from: 151, to: 500, label: "Low cap (rank 151–500)" },
};
const ORDER: CapBand[] = ["high", "mid", "low"];

export type DeskCoinRow = {
  id: string; symbol: string; name: string; image?: string | null;
  current_price: number; market_cap: number; total_volume: number; market_cap_rank: number | null;
  circulating_supply: number | null; max_supply: number | null; total_supply: number | null;
  high_24h: number | null; low_24h: number | null;
  ath: number | null; ath_change_percentage: number | null; ath_date: string | null; atl: number | null; atl_date: string | null;
  sparkline7d: number[];
  change: { h1: number | null; h24: number | null; d7: number | null; d30: number | null; y1: number | null };
};
export type DeskCoinProfile = { description: string; genesisDate: string | null; categories: string[]; hashingAlgorithm: string | null; homepage: string | null };

export type Shift = { key: string; day: string; index: 0 | 1 | 2; startsAt: string; endsAt: string };
export type CoinDesk = {
  shift: Shift;
  band: CapBand;
  bandLabel: string;
  coin: { id: string; name: string; symbol: string; image: string | null; coingeckoUrl: string; homepage: string | null };
  story: { intro: string | null; introSource: string | null; facts: string[]; warning: string | null };
  data: {
    price: number; change1h: number | null; change24h: number | null; change7d: number | null; change30d: number | null; change1y: number | null;
    marketCap: number; rank: number | null; volume24h: number; high24h: number | null; low24h: number | null;
    circulatingSupply: number | null; maxSupply: number | null; totalSupply: number | null;
    ath: number | null; athDate: string | null; athChangePct: number | null; atl: number | null; atlDate: string | null;
    sparkline7d: number[];
  };
  question: QuestionStep;
  fetchedAt: string;
};

const nn = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);
const money = (v: number) => (v >= 1e12 ? `$${(v / 1e12).toFixed(2)} trillion` : v >= 1e9 ? `$${(v / 1e9).toFixed(1)} billion` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)} million` : `$${Math.round(v).toLocaleString("en-US")}`);
const count = (v: number) => (v >= 1e12 ? `${(v / 1e12).toFixed(1)} trillion` : v >= 1e9 ? `${(v / 1e9).toFixed(1)} billion` : v >= 1e6 ? `${(v / 1e6).toFixed(1)} million` : Math.round(v).toLocaleString("en-US"));
const usd = (v: number) => `$${fmtPrice(v)}`;
const dateText = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** The 8-hour UTC shift a moment falls in. */
export function shiftOf(now: Date): Shift {
  const day = now.toISOString().slice(0, 10);
  const index = Math.floor(now.getUTCHours() / 8) as 0 | 1 | 2;
  const start = new Date(`${day}T${String(index * 8).padStart(2, "0")}:00:00Z`);
  return { key: `${day}T${String(index * 8).padStart(2, "0")}`, day, index, startsAt: start.toISOString(), endsAt: new Date(start.getTime() + 8 * 3600_000).toISOString() };
}
export const bandOf = (s: Shift): CapBand => ORDER[s.index];

/** Names of tokenised securities and asset-backed paper: real on CoinGecko, but not coins to teach with. */
const PAPER_NAME = /receivable|tokeni[sz]ed|real[- ]world|\bbonds?\b|\bshares?\b|\bstocks?\b|\bequity\b|\bloans?\b|\bsecurit(y|ies)\b|\betf\b|\bnotes?\b/i;
/** CoinGecko categories that mark the same thing (checked once the profile is fetched). */
export const PAPER_CATEGORY = /real world assets|tokenized|\brwa\b|stablecoin|wrapped|bridged|liquid staking|restaking/i;
/**
 * A coin people actually trade (owner 2026-12-13: "make sure Arnold's coins are legit"): real 24h volume,
 * price changes to talk about, a price that moved this week, and not a tokenised security.
 */
export function isLegit(r: DeskCoinRow): boolean {
  if (!(nn(r.total_volume) && r.total_volume >= 100_000)) return false;
  if (!nn(r.change.h24) || !nn(r.change.d7)) return false;
  if (r.change.d7 === 0 && (r.change.d30 ?? 0) === 0) return false;
  const s = r.sparkline7d.filter(nn);
  if (s.length >= 2) {
    const lo = Math.min(...s), hi = Math.max(...s);
    if (!(hi > 0) || (hi - lo) / hi < 0.005) return false; // pinned price: under 0.5% range all week
  }
  return !PAPER_NAME.test(r.name);
}

/** Coins in a band that make a fair lesson: ranked, not a stablecoin, not a copy or asset-backed token. */
export function eligible(rows: DeskCoinRow[], band: CapBand): DeskCoinRow[] {
  const b = BANDS[band];
  return rows
    .filter((r) => nn(r.market_cap_rank) && r.market_cap_rank >= b.from && r.market_cap_rank <= b.to && r.market_cap > 0 && nn(r.current_price))
    .filter((r) => !isStable({ id: r.id, symbol: r.symbol, price: r.current_price }) && !isCopy(r) && isLegit(r))
    .sort((a, b2) => a.market_cap_rank! - b2.market_cap_rank!);
}

/**
 * Which coin teaches this shift. A walk through the band that never shows the
 * same coin twice in a row for the band; the day decides where it starts.
 */
export function pickCoin(shift: Shift, rows: DeskCoinRow[]): DeskCoinRow | null {
  return pickCoins(shift, rows, 1)[0] ?? null;
}

/** The shift's coin first, then the next ones in the walk: fallbacks if a profile shows it isn't a real coin. */
export function pickCoins(shift: Shift, rows: DeskCoinRow[], n: number): DeskCoinRow[] {
  // High-cap shifts walk the owner's featured coins (BTC, SOL, ETH, BNB, HYPE; 2026-12-12). Mid and
  // low-cap shifts exist to show smaller coins, so they keep the whole band.
  const band = eligible(rows, bandOf(shift));
  const pool = bandOf(shift) === "high" ? preferFeatured(band) : band;
  if (!pool.length) return [];
  const dayNum = Math.floor(Date.parse(`${shift.day}T00:00:00Z`) / 86_400_000);
  const step = 7; // co-prime with most band sizes, so consecutive days jump around the band
  const rnd = seeded(`coin-desk-${bandOf(shift)}`);
  const offset = Math.floor(rnd() * pool.length);
  const first = (offset + dayNum * step) % pool.length;
  return Array.from({ length: Math.min(n, pool.length) }, (_, i) => pool[(first + i) % pool.length]);
}

/** First sentences of CoinGecko's description, as plain text (links and HTML removed). Null if there isn't one. */
export function descriptionExcerpt(html: string, maxChars = 360): string | null {
  const text = html
    .replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length < 40) return null;
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [text];
  let out = "";
  for (const s of sentences) {
    if (out && (out + s).length > maxChars) break;
    out += s;
  }
  out = out.trim();
  if (out.length > maxChars + 80) out = out.slice(0, maxChars).replace(/\s+\S*$/, "") + "…";
  return out || null;
}

/** Facts read straight from CoinGecko's data. */
export function factsOf(r: DeskCoinRow, p: DeskCoinProfile | null): string[] {
  const f: string[] = [];
  if (nn(r.market_cap_rank)) f.push(`**Rank #${r.market_cap_rank}** by market cap, worth about **${money(r.market_cap)}**.`);
  if (nn(r.ath) && r.ath_date) f.push(`All-time high: **${usd(r.ath)}** on ${dateText(r.ath_date)}${nn(r.ath_change_percentage) ? `. Today it's **${fmtPct(r.ath_change_percentage)}** from there.` : "."}`);
  if (nn(r.circulating_supply)) f.push(nn(r.max_supply) ? `**${count(r.circulating_supply)}** coins out of a maximum **${count(r.max_supply)}**.` : `**${count(r.circulating_supply)}** coins out, with no maximum supply listed.`);
  if (p?.genesisDate) f.push(`CoinGecko lists its start (genesis) date as ${dateText(p.genesisDate)}.`);
  if (p?.hashingAlgorithm) f.push(`Mining algorithm: ${p.hashingAlgorithm}.`);
  const cats = (p?.categories ?? []).slice(0, 3);
  if (cats.length) f.push(`CoinGecko categories: ${cats.join(", ")}.`);
  return f;
}

const src = (r: DeskCoinRow, fetchedAt: string): DataSource => ({ provider: "CoinGecko", endpoint: "/coins/markets", coin: r.id, coinName: r.name, fetchedAt });

/** One quick question from the coin's own numbers. The shift picks which kind; unfair ones are skipped. */
export function questionFor(shift: Shift, r: DeskCoinRow, fetchedAt: string): QuestionStep {
  const rnd = seeded(`coin-desk-q-${shift.key}`);
  const data = src(r, fetchedAt);
  const table = {
    columns: [r.name, ""],
    rows: [
      { cells: ["Price", usd(r.current_price)] },
      { cells: ["Market cap", money(r.market_cap)] },
      { cells: ["Rank", nn(r.market_cap_rank) ? `#${r.market_cap_rank}` : "–"] },
      { cells: ["24h change", nn(r.change.h24) ? fmtPct(r.change.h24) : "–"] },
      { cells: ["7-day change", nn(r.change.d7) ? fmtPct(r.change.d7) : "–"] },
      { cells: ["From all-time high", nn(r.ath_change_percentage) ? fmtPct(r.ath_change_percentage) : "–"] },
    ],
    note: "Real numbers from CoinGecko.",
  };
  const kinds: (() => QuestionStep | null)[] = [
    () => {
      const band = (["high", "mid", "low"] as CapBand[]).find((b) => nn(r.market_cap_rank) && r.market_cap_rank >= BANDS[b].from && r.market_cap_rank <= BANDS[b].to);
      if (!band) return null;
      return {
        kind: "choice", id: "coin-desk-band", phase: "conquer", prompt: `Rank #${r.market_cap_rank}. Is ${r.name} a high, mid or low cap coin?`,
        choices: (["high", "mid", "low"] as CapBand[]).map((b) => ({ id: b, label: BANDS[b].label })), answer: band,
        explain: `${r.name} is number ${r.market_cap_rank}, worth about ${money(r.market_cap)}, so it counts as a ${band} cap coin. On Soltopia, high caps are ranks 1 to 20, mid caps 21 to 150, and low caps 151 to 500.`,
        table, data,
      } satisfies ChoiceStep;
    },
    () => {
      const a = r.ath_change_percentage; if (!nn(a) || a > -3) return null;
      const edges = [-25, -50, -75, -90];
      if (edges.some((e) => Math.abs(a - e) < 3)) return null;
      const labels = ["Less than 25% below", "25% to 50% below", "50% to 75% below", "75% to 90% below", "More than 90% below"];
      const i = edges.filter((e) => a <= e).length;
      return {
        kind: "choice", id: "coin-desk-ath", phase: "conquer", prompt: `How far below its all-time high is ${r.name} today?`,
        choices: labels.map((l, k) => ({ id: String(k), label: l })), answer: String(i),
        explain: `${r.name} is at ${usd(r.current_price)} today, while its record high was ${usd(r.ath!)}. That puts it ${fmtPct(a)} below its best price ever.`, table, data,
      } satisfies ChoiceStep;
    },
    () => {
      const h = r.change.h24, w = r.change.d7; if (!nn(h) || !nn(w) || Math.abs(h) < 0.3 || Math.abs(w) < 0.5) return null;
      return {
        kind: "fill", id: "coin-desk-moves", phase: "conquer", prompt: `${r.name}: read the table.`, text: "Over 24 hours it's ___, and over 7 days it's ___.",
        options: ["up", "down"], answer: [h > 0 ? "up" : "down", w > 0 ? "up" : "down"],
        explain: `${r.name} changed ${fmtPct(h)} over 24 hours and ${fmtPct(w)} over 7 days. Reading both tells you more than one number alone.`, table, data,
      } satisfies FillStep;
    },
    () => {
      if (!nn(r.circulating_supply) || r.circulating_supply <= 0) return null;
      const v = r.current_price * r.circulating_supply;
      const opts = [v, v * 10, v / 10].map((x) => money(x));
      if (new Set(opts).size < 3) return null;
      return {
        kind: "choice", id: "coin-desk-mcap", phase: "conquer", prompt: `${r.name}: price × coins out = market cap. Roughly how much is that?`,
        choices: [[0, 2, 1], [2, 0, 1], [1, 2, 0]][Math.floor(rnd() * 3)].map((k) => ({ id: String(k), label: opts[k] })), answer: "0",
        explain: `${usd(r.current_price)} × ${count(r.circulating_supply)} coins comes to about ${money(v)}. That total is the coin's market cap, its size in the market.`,
        table: { columns: [r.name, ""], rows: [{ cells: ["Price", usd(r.current_price)] }, { cells: ["Coins out", count(r.circulating_supply)] }], note: "Real numbers from CoinGecko." }, data,
      } satisfies ChoiceStep;
    },
  ];
  const start = Math.floor(rnd() * kinds.length);
  for (let k = 0; k < kinds.length; k++) {
    const q = kinds[(start + k) % kinds.length]();
    if (q) return q;
  }
  return kinds[0]()!; // the band question always works for a ranked coin
}

export const LOW_CAP_WARNING = "Not advice. Low caps are risky: small coins can swing hard, are easier to manipulate, and some go to zero.";

export function buildCoinDesk(shift: Shift, r: DeskCoinRow, profile: DeskCoinProfile | null, fetchedAt: string): CoinDesk {
  const band = bandOf(shift);
  const intro = profile ? descriptionExcerpt(profile.description) : null;
  return {
    shift, band, bandLabel: BANDS[band].label,
    coin: { id: r.id, name: r.name, symbol: r.symbol.toUpperCase(), image: r.image ?? null, coingeckoUrl: `https://www.coingecko.com/en/coins/${encodeURIComponent(r.id)}`, homepage: profile?.homepage ?? null },
    story: {
      intro,
      // CoinGecko descriptions are often written by the project itself, so say so.
      introSource: intro ? "How the project describes itself on CoinGecko: their words, not checked facts." : null,
      facts: factsOf(r, profile),
      warning: band === "low" ? LOW_CAP_WARNING : band === "mid" ? "Not advice. Mid caps usually swing more than the biggest coins." : "Not advice. Even the biggest coins can fall a long way.",
    },
    data: {
      price: r.current_price, change1h: r.change.h1, change24h: r.change.h24, change7d: r.change.d7, change30d: r.change.d30, change1y: r.change.y1,
      marketCap: r.market_cap, rank: r.market_cap_rank, volume24h: r.total_volume, high24h: r.high_24h, low24h: r.low_24h,
      circulatingSupply: r.circulating_supply, maxSupply: r.max_supply, totalSupply: r.total_supply,
      ath: r.ath, athDate: r.ath_date, athChangePct: r.ath_change_percentage, atl: r.atl, atlDate: r.atl_date,
      sparkline7d: r.sparkline7d,
    },
    question: questionFor(shift, r, fetchedAt),
    fetchedAt,
  };
}
