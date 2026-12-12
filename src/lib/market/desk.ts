// Arnold's Desk: one real story from today's market and one question about it.
// Same for every player on the same UTC day. If today's numbers don't give a
// clear, fair answer for a story, the next story type is tried; never guessed.
import type { BarPickStep, ChoiceStep, DataSource, QuestionStep } from "../lesson/types.ts";
import { fmtPct } from "./candles.ts";
import { seeded } from "./rival.ts";

// The owner's featured coins (2026-12-12) plus two stablecoins for the peg story.
export const DESK_COINS = ["bitcoin", "solana", "ethereum", "binancecoin", "hyperliquid", "usd-coin", "tether"] as const;
const STABLES = ["usd-coin", "tether"];

export type DeskRow = { id: string; symbol: string; name: string; current_price: number; total_volume: number; price_change_percentage_24h: number | null };
export type DeskStory = "mover" | "updown" | "peg" | "volume";
export type Desk = { day: string; story: DeskStory; note: string; lesson: string; question: QuestionStep; fetchedAt: string };
type Story = Omit<Desk, "day" | "fetchedAt">;

const src = (rows: DeskRow[], fetchedAt: string): DataSource => ({ provider: "CoinGecko", endpoint: "/coins/markets", coin: rows.map((r) => r.id).join(","), coinName: rows.map((r) => r.name).join(", "), fetchedAt });
const bn = (v: number) => (v >= 1e9 ? `$${(v / 1e9).toFixed(1)} billion` : `$${(v / 1e6).toFixed(0)} million`);
const moving = (rows: DeskRow[]) => rows.filter((r) => !STABLES.includes(r.id) && r.price_change_percentage_24h !== null && Number.isFinite(r.price_change_percentage_24h));

function mover(rows: DeskRow[], fetchedAt: string): Story | null {
  const ok = moving(rows);
  if (ok.length < 3) return null;
  const by = [...ok].sort((a, b) => Math.abs(b.price_change_percentage_24h!) - Math.abs(a.price_change_percentage_24h!));
  if (Math.abs(by[0].price_change_percentage_24h!) - Math.abs(by[1].price_change_percentage_24h!) < 0.25) return null;
  const q: BarPickStep = {
    kind: "bar-pick", id: "desk-mover", phase: "conquer",
    prompt: "Tap the coin with the biggest 24-hour move, up or down.",
    bars: ok.map((r) => ({ label: r.name, value: r.price_change_percentage_24h!, display: fmtPct(r.price_change_percentage_24h!) })),
    answer: ok.indexOf(by[0]),
    explain: `${by[0].name} moved ${fmtPct(by[0].price_change_percentage_24h!)}, the biggest swing on the board today. A big move tells you the coin is volatile. It is not a signal to buy or sell.`,
    data: src(ok, fetchedAt),
  };
  return { story: "mover", note: "My board is busy today. One coin swung harder than the rest. Can you spot it?", lesson: "Ali taught you volatility: how far a price swings. Size counts, up or down.", question: q };
}

function updown(rows: DeskRow[], fetchedAt: string): Story | null {
  const ok = moving(rows).filter((r) => Math.abs(r.price_change_percentage_24h!) >= 0.1);
  if (ok.length < 4) return null;
  const up = ok.filter((r) => r.price_change_percentage_24h! > 0).length;
  const opts = new Set([up]);
  for (const d of [1, -1, 2, -2]) if (opts.size < 3 && up + d >= 0 && up + d <= ok.length) opts.add(up + d);
  const q: ChoiceStep = {
    kind: "choice", id: "desk-updown", phase: "conquer",
    prompt: "How many of these coins are up over the last 24 hours?",
    choices: [...opts].sort((a, b) => a - b).map((n) => ({ id: String(n), label: `${n} of ${ok.length}` })),
    answer: String(up),
    explain: `${up} coins are up and ${ok.length - up} are down. A plus sign means the price is higher than it was 24 hours ago.`,
    table: { columns: ["Coin", "24h change"], rows: ok.map((r) => ({ cells: [r.name, fmtPct(r.price_change_percentage_24h!)] })), note: "CoinGecko, last 24 hours." },
    data: src(ok, fetchedAt),
  };
  return { story: "updown", note: "Which way did the market lean today? Count it from the real numbers.", lesson: "Ali taught you the 24h change: + means higher than yesterday, − means lower.", question: q };
}

function peg(rows: DeskRow[], fetchedAt: string, rnd: () => number): Story | null {
  const st = rows.filter((r) => STABLES.includes(r.id) && Number.isFinite(r.current_price));
  if (!st.length) return null;
  const c = st[Math.floor(rnd() * st.length)];
  const cents = Math.abs(c.current_price - 1) * 100;
  if (cents > 0.3 && cents < 1) return null; // too close to the line to be a fair question
  const holding = cents <= 0.3;
  const px = "$" + c.current_price.toFixed(4);
  const q: ChoiceStep = {
    kind: "choice", id: "desk-peg", phase: "conquer",
    prompt: `${c.name} is at ${px}. Is it holding its $1 peg?`,
    choices: [{ id: "yes", label: "Yes: within a cent of $1" }, { id: "no", label: "No: a cent or more away" }],
    answer: holding ? "yes" : "no",
    explain: holding ? `At ${px}, it is within a cent of $1, so it is holding its peg. That is exactly what a stablecoin is built to do.` : `At ${px}, it is ${cents.toFixed(1)} cents away from $1, so it is off its peg today. For a stablecoin, that gap is worth keeping an eye on.`,
    data: src([c], fetchedAt),
  };
  return { story: "peg", note: `Stablecoins should sit at $1. Let's check ${c.name} today.`, lesson: "Ellie taught you stablecoins: tokens built to stay at $1.", question: q };
}

function volume(rows: DeskRow[], fetchedAt: string): Story | null {
  const ok = rows.filter((r) => Number.isFinite(r.total_volume) && r.total_volume > 0);
  if (ok.length < 3) return null;
  const by = [...ok].sort((a, b) => b.total_volume - a.total_volume);
  if (by[0].total_volume < by[1].total_volume * 1.1) return null;
  const q: BarPickStep = {
    kind: "bar-pick", id: "desk-volume", phase: "conquer",
    prompt: "Tap the coin with the most money traded in 24 hours.",
    bars: ok.map((r) => ({ label: r.name, value: r.total_volume, display: bn(r.total_volume) })),
    answer: ok.indexOf(by[0]),
    explain: `${by[0].name} had about ${bn(by[0].total_volume)} traded in 24 hours, the most of these. The most traded coin isn't always the one with the highest price.`,
    data: src(ok, fetchedAt),
  };
  return { story: "volume", note: "Price isn't everything. Where did the most money change hands today?", lesson: "Ali taught you volume: the money traded, not the price.", question: q };
}

export const DESK_STORIES: DeskStory[] = ["mover", "updown", "peg", "volume"];

/** Today's desk. The day picks which story to try first; the others are fallbacks. Null if none is fair today. */
export function buildDesk(day: string, rows: DeskRow[], fetchedAt: string): Desk | null {
  const rnd = seeded(`desk:${day}`);
  const start = Math.floor(rnd() * DESK_STORIES.length);
  for (let i = 0; i < DESK_STORIES.length; i++) {
    const kind = DESK_STORIES[(start + i) % DESK_STORIES.length];
    const d = kind === "mover" ? mover(rows, fetchedAt) : kind === "updown" ? updown(rows, fetchedAt) : kind === "peg" ? peg(rows, fetchedAt, rnd) : volume(rows, fetchedAt);
    if (d) return { day, fetchedAt, ...d };
  }
  return null;
}
