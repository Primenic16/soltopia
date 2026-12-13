// Arnold's billboard and Desk: pure builders over CoinGecko-shaped rows.
// The rows below are test fixtures, not market data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { arnoldLine, buildBillboard } from "../src/lib/market/billboard.ts";
import { buildDesk, DESK_STORIES, type DeskRow } from "../src/lib/market/desk.ts";
import { isCorrect } from "../src/lib/lesson/engine.ts";

const T = "2026-12-11T08:00:00.000Z";
const row = (id: string, name: string, price: number, chg: number | null, vol = 1e9): DeskRow => ({ id, symbol: id.slice(0, 3), name, current_price: price, total_volume: vol, price_change_percentage_24h: chg });

test("billboard: keeps the fixed coin order and describes, never predicts", () => {
  const b = buildBillboard([row("solana", "Solana", 150, -6.2), row("bitcoin", "Bitcoin", 90000, 0.4), row("usd-coin", "USDC", 0.9998, 0), row("ethereum", "Ethereum", 3000, 2.1), row("dogecoin", "Dogecoin", 0.2, 1)], T);
  assert.deepEqual(b.items.map((i) => i.id), ["bitcoin", "ethereum", "solana", "usd-coin"]);
  assert.equal(b.items[2].dir, "down");
  assert.match(b.items[2].line, /big move/i);
  assert.match(b.items[3].line, /peg/);
  for (const i of b.items) assert.doesNotMatch(i.line, /\b(buy|sell|will|should go|expect)\b/i);
});

test("billboard: a stablecoin off its peg is flagged", () => {
  assert.match(arnoldLine(row("usd-coin", "USDC", 0.97, -2)), /3\.0 cents off/);
});

test("desk: same day gives the same story; answers are computed from the rows", () => {
  const rows = [row("bitcoin", "Bitcoin", 90000, 1.2, 40e9), row("ethereum", "Ethereum", 3000, -2.5, 20e9), row("solana", "Solana", 150, 7.9, 5e9), row("ripple", "XRP", 2, 0.6, 3e9), row("dogecoin", "Dogecoin", 0.2, -1.1, 2e9), row("usd-coin", "USDC", 1.0001, 0, 8e9), row("tether", "Tether", 1, 0, 60e9)];
  const a = buildDesk("2026-12-11", rows, T)!;
  const b = buildDesk("2026-12-11", rows, T)!;
  assert.equal(a.story, b.story);
  assert.ok(DESK_STORIES.includes(a.story));
  const q = a.question;
  const answer = q.kind === "bar-pick" ? q.answer : q.kind === "choice" ? q.answer : null;
  assert.notEqual(answer, null);
  assert.ok(isCorrect(q, answer!));
  // Across many days every story type shows up and each answer checks out.
  const seen = new Set<string>();
  for (let d = 1; d <= 28; d++) {
    const desk = buildDesk(`2027-01-${String(d).padStart(2, "0")}`, rows, T)!;
    seen.add(desk.story);
    if (desk.story === "mover") assert.equal(desk.question.kind === "bar-pick" && desk.question.answer, 2); // Solana +7.9%
    if (desk.story === "updown") assert.equal(desk.question.kind === "choice" && desk.question.answer, "3");
    if (desk.story === "peg") assert.equal(desk.question.kind === "choice" && desk.question.answer, "yes");
  }
  assert.equal(seen.size, 4);
});

test("desk: no fair question means no desk, never a guess", () => {
  assert.equal(buildDesk("2026-12-11", [row("usd-coin", "USDC", 0.995, 0, 0)], T), null);
});

test("market strip: whole-market numbers from /global, null instead of a stand-in", async () => {
  const { buildPulse, fmtCap, ago } = await import("../src/lib/market/billboard.ts");
  assert.equal(fmtCap(3.214e12), "$3.21T");
  assert.equal(fmtCap(845.2e9), "$845.2B");
  const p = buildPulse({ totalMarketCapUsd: 1.77e12, btcDominance: 54.51, change24h: -0.9 })!;
  assert.deepEqual(p, { cap: "$1.77T", capChange: "-0.90%", capDir: "down", capChangePct: -0.9, btcDominance: "54.5%", fearGreed: null });
  // CoinGecko's own Fear & Greed index, passed through as given, with its sentiment in words.
  const fg = buildPulse({ totalMarketCapUsd: 1.77e12, btcDominance: 54.51, change24h: -0.9, fearGreed: { value: 12, sentiment: "extreme_fear" } })!;
  assert.deepEqual(fg.fearGreed, { value: 12, label: "Extreme fear" });
  assert.equal(buildPulse(null), null);
  assert.equal(buildPulse({ totalMarketCapUsd: Number.NaN, btcDominance: 50, change24h: 1 }), null);
  const q = buildPulse({ totalMarketCapUsd: 2e12, btcDominance: Number.NaN, change24h: null })!;
  assert.equal(q.capChange, null);
  assert.equal(q.btcDominance, null);
  const now = Date.parse(T);
  assert.equal(ago(T, now + 20_000), "just now");
  assert.equal(ago(T, now + 4 * 60_000), "4 min ago");
  assert.equal(ago(T, now + 125 * 60_000), "2 h ago");
});
