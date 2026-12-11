// Daily Rival determinism and fairness. Candles are hand-made test fixtures.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDailyRival, dailyCandlesBefore, seeded, type RivalSeries } from "../src/lib/market/rival.ts";
import type { Candle } from "../src/lib/market/candles.ts";

const H4 = 4 * 3600_000;
const start = Date.UTC(2026, 10, 15); // 15 Nov 2026 00:00 UTC

/** 4-hour candles (t = close time) following a daily drift, with a little wiggle. */
function series(coin: string, base: number, drift: number, days: number, extraAfter = 0): RivalSeries {
  const rnd = seeded(coin);
  const cs: Candle[] = [];
  let p = base;
  for (let i = 0; i < days * 6 + extraAfter; i++) {
    const o = p;
    const c = o * (1 + drift / 6 + (rnd() - 0.5) * 0.01);
    cs.push({ t: start + (i + 1) * H4, o, h: Math.max(o, c) * (1 + rnd() * 0.004), l: Math.min(o, c) * (1 - rnd() * 0.004), c });
    p = c;
  }
  return { coin, coinName: coin.toUpperCase(), candles4h: cs, fetchedAt: "2026-12-09T05:00:00Z" };
}

const DAY = "2026-12-09";
const make = (extra = 0) => [series("bitcoin", 47000, 0.002, 24, extra), series("ethereum", 1400, -0.012, 24, extra), series("solana", 59, 0.02, 24, extra)];

test("same day, same questions, same rival", () => {
  const a = buildDailyRival(DAY, make());
  const b = buildDailyRival(DAY, make());
  assert.deepEqual(a, b);
  assert.ok(a.steps.length >= 3 && a.steps.length <= 8);
  assert.equal(a.rivalCorrect.filter(Boolean).length, a.rivalScore);
  assert.ok(a.rivalScore >= 1 && a.rivalScore <= a.steps.length);
});

test("candles that close later today don't change today's questions", () => {
  const a = buildDailyRival(DAY, make(0));
  const b = buildDailyRival(DAY, make(5)); // five more 4-hour candles inside today
  assert.deepEqual(a.steps, b.steps);
  assert.equal(a.rivalScore, b.rivalScore);
});

test("only whole UTC days before the rival day are used", () => {
  const d = dailyCandlesBefore(make(3)[0].candles4h, DAY);
  const dayStart = Date.parse(`${DAY}T00:00:00Z`);
  assert.ok(d.every((c) => c.t <= dayStart));
  assert.equal(d[d.length - 1].t, dayStart, "last candle is yesterday, closing at midnight");
  assert.equal(d.length, 14);
});

test("answers match the data (week trend and best week)", () => {
  const r = buildDailyRival(DAY, make());
  for (const s of r.steps) {
    assert.equal(s.data?.provider, "CoinGecko");
    if (s.id === "rival-trend-solana" && s.kind === "choice") assert.equal(s.answer, "up");
    if (s.id === "rival-trend-ethereum" && s.kind === "choice") assert.equal(s.answer, "down");
    if (s.id === "rival-best-week" && s.kind === "choice") assert.equal(s.answer, "solana");
  }
});

test("different days get a different mix", () => {
  const days = ["2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12"].map((d) => {
    // shift data so each day has a full window
    const shift = (Date.parse(`${d}T00:00:00Z`) - Date.parse(`${DAY}T00:00:00Z`)) / H4;
    const s = make(shift);
    return buildDailyRival(d, s).steps.map((x) => x.id).join("|");
  });
  assert.ok(new Set(days).size > 1);
});

test("not enough data: no questions rather than made-up ones", () => {
  const r = buildDailyRival(DAY, [series("solana", 59, 0.02, 3)]);
  assert.equal(r.steps.length, 0);
});
