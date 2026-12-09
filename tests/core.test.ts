// Unit tests for the pure game core. Run: npm test
// Candles below are hand-made test fixtures, never shown to players.
import { test } from "node:test";
import assert from "node:assert/strict";
import { key, showsData } from "./answer.ts";
import { answer, expandLive, next, score, start, current, finished } from "../src/lib/lesson/engine.ts";
import type { Step, QuestionStep } from "../src/lib/lesson/types.ts";
import { applyMissionResult, emptyProgression, migrate, dayBefore, liveStreak, REWARDS } from "../src/lib/progression.ts";
import { readTrend, toCandles, widestCandle, clearlyWidest, type Candle } from "../src/lib/market/candles.ts";
import { buildCandleReader, buildMarketPulse, buildTrendSpotter, combineByUtcDay } from "../src/lib/market/challenges.ts";

const card: Step = { kind: "card", id: "c1", phase: "learn", title: "t", body: "b" };
const q = (id: string, ans = "a", phase: "practise" | "conquer" = "practise"): QuestionStep => ({
  kind: "choice",
  id,
  phase,
  prompt: "p",
  choices: [
    { id: "a", label: "A" },
    { id: "b", label: "B" },
  ],
  answer: ans,
  explain: "e",
});

test("engine: right answers move on, wrong ones come back once", () => {
  let s = start([card, q("q1"), q("q2")]);
  s = next(s); // card
  s = answer(s, "b"); // q1 wrong
  assert.equal(s.feedback?.correct, false);
  assert.equal(s.queue.length, 4, "q1 re-queued");
  s = next(s);
  s = answer(s, "a"); // q2 right
  s = next(s);
  assert.equal(current(s)?.id, "q1");
  s = answer(s, "b"); // wrong again: not re-queued twice
  assert.equal(s.queue.length, 4);
  s = next(s);
  assert.ok(finished(s));
  const sc = score(s);
  assert.equal(sc.total, 2);
  assert.equal(sc.correct, 1, "only first tries count");
  assert.equal(sc.stars, 1);
});

test("engine: double tap does not record two answers", () => {
  let s = start([q("q1")]);
  s = answer(s, "a");
  s = answer(s, "b");
  assert.equal(s.attempts.length, 1);
  assert.equal(s.feedback?.correct, true);
});

test("engine: cannot skip a question without answering", () => {
  const s = start([q("q1")]);
  assert.throws(() => next(s));
});

test("engine: live placeholder expands into real questions; conquered needs all right", () => {
  let s = start([q("q1"), { kind: "live", id: "L", phase: "conquer", challenge: "market-pulse", title: "t", intro: "i" }]);
  s = next(answer(s, "a"));
  assert.throws(() => next(s), /live/);
  s = expandLive(s, [q("live1", "a", "conquer"), q("live2", "b", "conquer")]);
  s = next(answer(s, "a"));
  s = next(answer(s, "b"));
  assert.ok(finished(s));
  const sc = score(s);
  assert.equal(sc.stars, 3);
  assert.equal(sc.conquered, true);
});

test("rewards: first clear pays once, replays never double-pay", () => {
  const now = new Date("2026-12-09T10:00:00Z");
  let s = emptyProgression();
  const r1 = applyMissionResult(s, { missionId: "m1", stars: 2, conquered: true }, now, "2026-12-09");
  assert.equal(r1.award.xp, REWARDS.firstClearXp + 2 * REWARDS.perStarXp + REWARDS.conquerXp);
  assert.equal(r1.award.fragment, true);
  s = r1.state;

  const r2 = applyMissionResult(s, { missionId: "m1", stars: 2, conquered: true }, now, "2026-12-09");
  assert.equal(r2.award.xp, REWARDS.replayXp, "same result again: practice XP only");
  assert.equal(r2.award.fragment, false);
  assert.equal(r2.award.conquerBonus, false);
  s = r2.state;

  const r3 = applyMissionResult(s, { missionId: "m1", stars: 3, conquered: false }, now, "2026-12-09");
  assert.equal(r3.award.xp, REWARDS.replayXp + REWARDS.perStarXp, "only the one new star is paid");
  assert.equal(r3.state.missions.m1.stars, 3);
  assert.equal(r3.state.missions.m1.conquered, true, "conquered stays true");
  assert.equal(r3.state.ledger.fragments.length, 1);
});

test("streaks: +1 next day, reset after a gap, same day unchanged", () => {
  const t = new Date();
  let s = applyMissionResult(emptyProgression(), { missionId: "m1", stars: 1, conquered: false }, t, "2026-12-09").state;
  assert.equal(s.streak, 1);
  s = applyMissionResult(s, { missionId: "m2", stars: 1, conquered: false }, t, "2026-12-09").state;
  assert.equal(s.streak, 1);
  s = applyMissionResult(s, { missionId: "m2", stars: 1, conquered: false }, t, "2026-12-10").state;
  assert.equal(s.streak, 2);
  s = applyMissionResult(s, { missionId: "m2", stars: 1, conquered: false }, t, "2026-12-13").state;
  assert.equal(s.streak, 1);
  assert.equal(dayBefore("2026-03-01"), "2026-02-28");
  assert.equal(liveStreak(s, "2026-12-15"), 0);
});

test("storage junk resets cleanly", () => {
  const s = applyMissionResult(emptyProgression(), { missionId: "m1", stars: 1, conquered: false }, new Date(), "2026-12-09").state;
  assert.deepEqual(migrate("garbage"), emptyProgression());
  assert.deepEqual(migrate({ version: 1, xp: 999 }), emptyProgression());
  assert.equal(migrate(JSON.parse(JSON.stringify(s))).xp, s.xp);
});

const C = (o: number, h: number, l: number, c: number, i: number): Candle => ({ t: 1_700_000_000_000 + i * 1800_000, o, h, l, c });

test("candles: parse, widest, trend rule", () => {
  const cs = toCandles([[2, 10, 11, 9, 10.5], [1, 10, 10.2, 9.9, 10], ["x"], [3, 1, 0, 2, 1]]);
  assert.equal(cs.length, 2, "bad rows dropped (incl. high < low), sorted by time");
  assert.equal(cs[0].t, 1);

  const flat = [C(10, 10.1, 9.9, 10, 0), C(10, 10.1, 9.9, 10, 1), C(10, 12, 9, 11, 2)];
  assert.equal(widestCandle(flat), 2);
  assert.ok(clearlyWidest(flat, 2));

  const up = Array.from({ length: 20 }, (_, i) => C(100 + i, 101 + i, 99 + i, 100.5 + i, i));
  assert.equal(readTrend(up).trend, "up");
  const down = up.map((c, i) => C(200 - i, 201 - i, 199 - i, 199.5 - i, i));
  assert.equal(readTrend(down).trend, "down");
  const side = Array.from({ length: 20 }, (_, i) => C(100, 101, 99, i % 2 ? 100.5 : 99.5, i));
  assert.equal(readTrend(side).trend, "sideways");
  const meh = Array.from({ length: 20 }, (_, i) => C(100 + i * 0.18, 101, 99, 100 + i * 0.18, i));
  assert.equal(readTrend(meh).trend, "unclear", "3.4% is neither a trend nor sideways");
});

test("challenge builders: answers come from the data; unclear data is skipped", () => {
  const rows = [
    { id: "bitcoin", name: "Bitcoin", symbol: "btc", current_price: 47000, total_volume: 30e9, price_change_percentage_24h: -1.1 },
    { id: "ethereum", name: "Ethereum", symbol: "eth", current_price: 1400, total_volume: 12e9, price_change_percentage_24h: 0.4 },
    { id: "solana", name: "Solana", symbol: "sol", current_price: 59, total_volume: 2e9, price_change_percentage_24h: 3.2 },
  ];
  const pulse = buildMarketPulse(rows, "2026-12-09T00:00:00Z");
  const byId = Object.fromEntries(pulse.map((s) => [s.id, s]));
  assert.equal(key(byId["pulse-sol-direction"]), "up/buyers");
  assert.equal(key(byId["pulse-biggest-move"]), "Solana");
  assert.equal(key(byId["pulse-most-volume"]), "Bitcoin");
  assert.ok(pulse.every((s) => s.data?.provider === "CoinGecko"));

  const tie = rows.map((r) => ({ ...r, price_change_percentage_24h: 1.0, total_volume: 1e9 }));
  const ids = buildMarketPulse(tie, "x").map((s) => s.id);
  assert.ok(!ids.includes("pulse-biggest-move") && !ids.includes("pulse-most-volume"), "no fair answer, no question");

  const cs = [...Array.from({ length: 12 }, (_, i) => C(10, 10.2, 9.8, i % 3 ? 10.1 : 9.9, i)), C(10, 15, 5, 14, 12), C(1, 2, 0, 1, 13)];
  const reader = buildCandleReader(cs, "solana", "Solana", "x", "30-minute");
  const widest = reader.find((s) => s.id === "candle-widest");
  assert.ok(widest && widest.kind === "chart-pick");
  assert.equal(widest.chart.candles.length, 12, "newest (forming) candle dropped");
  assert.equal(widest.answer, 11);
  const kind = reader.find((s) => s.id === "candle-kind");
  assert.equal(kind?.kind === "choice" && kind.answer, "bullish");

  const up = Array.from({ length: 20 }, (_, i) => C(100 + i, 101 + i, 99 + i, 100.5 + i, i));
  const trend = buildTrendSpotter([{ coin: "solana", coinName: "Solana", candles: up, fetchedAt: "x" }]);
  assert.equal(trend.find((s) => s.id === "trend-read")?.kind === "choice" && (trend.find((s) => s.id === "trend-read") as { answer: string }).answer, "up");
});

test("combineByUtcDay builds exact daily candles from whole days only", () => {
  const H4 = 4 * 3600_000;
  const day0 = Date.UTC(2026, 11, 1);
  const four = Array.from({ length: 13 }, (_, i) => ({ t: day0 + (i + 1) * H4, o: i, h: i + 5, l: i - 5, c: i + 1 }));
  const d = combineByUtcDay(four, H4);
  assert.equal(d.length, 2, "13th candle is a partial day and is dropped");
  assert.deepEqual(d[0], { t: day0 + 6 * H4, o: 0, h: 10, l: -5, c: 6 });
});
