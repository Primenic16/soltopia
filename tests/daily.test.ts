// Real-data builders from daily candles and /global: answers come from the data; unclear data is skipped.
import { test } from "node:test";
import assert from "node:assert/strict";
import { key } from "./answer.ts";
import { buildGlobalMarket, buildMovingAverage, buildPercentChange, buildRangeFinder, buildVolatilityCheck, type DailySeries } from "../src/lib/market/daily.ts";

const DAY = 86_400_000;
const T0 = Date.parse("2026-11-20T00:00:00Z");
/** Daily candles from a list of closes; each day opens at the previous close and swings by range% around its body. */
function series(coin: string, closes: number[], range = 2): DailySeries {
  const days = closes.map((c, i) => {
    const o = i === 0 ? c : closes[i - 1];
    return { t: T0 + (i + 1) * DAY, o, h: Math.max(o, c) * (1 + range / 200), l: Math.min(o, c) * (1 - range / 200), c };
  });
  return { coin, coinName: coin[0].toUpperCase() + coin.slice(1), days, fetchedAt: "2026-12-09T10:00:00Z" };
}
const label = (q: { choices?: { id: string; label: string }[]; answer: string | number }) => q.choices!.find((c) => c.id === q.answer)!.label;
const rising = Array.from({ length: 14 }, (_, i) => 100 + i * 2); // 100..126

test("range finder: top of the range and where the last close sits", () => {
  const qs = buildRangeFinder([series("solana", rising)]);
  const top = qs.find((q) => q.id === "range-top")!;
  const hi = Math.max(...series("solana", rising).days.map((d) => d.h));
  assert.equal(label(top as never), `$${hi.toFixed(2)}`);
  assert.equal(qs.find((q) => q.id === "range-where")!.answer, "top");
});

test("range finder: no 'where' question when the close is mid-range", () => {
  const mid = [100, 120, 100, 120, 100, 120, 100, 120, 100, 120, 100, 120, 100, 110];
  assert.equal(buildRangeFinder([series("solana", mid)]).some((q) => q.id === "range-where"), false);
});

test("moving average: above and rising on a steady climb", () => {
  const qs = buildMovingAverage([series("solana", rising)]);
  assert.equal(qs.find((q) => q.id === "ma-above")!.answer, "above");
  assert.equal(qs.find((q) => q.id === "ma-slope")!.answer, "rising");
});

test("moving average: flat prices ask nothing", () => {
  assert.equal(buildMovingAverage([series("solana", Array(14).fill(100), 1)]).length, 0);
});

test("volatility: the coin with the widest daily ranges wins, clear gap required", () => {
  const flat = Array(14).fill(100);
  const qs = buildVolatilityCheck([series("bitcoin", flat, 2), series("ethereum", flat, 3), series("solana", flat, 6)]);
  assert.equal(key(qs.find((q) => q.id === "vol-most")), "Solana");
  assert.equal(qs.find((q) => q.id === "vol-typical")!.answer, "3to8");
  assert.equal(qs.find((q) => q.id === "vol-widest")!.answer, "w10");
  const tie = buildVolatilityCheck([series("bitcoin", flat, 5), series("solana", flat, 5.1)]);
  assert.equal(tie.some((q) => q.id === "vol-most"), false);
});

test("percent change: 7-day bucket and the $100 maths", () => {
  const qs = buildPercentChange([series("solana", rising)]);
  // close 7 days before the last (112) to the last (126): +12.5%
  assert.equal(qs.find((q) => q.id === "pct-week")!.answer, "bigup");
  assert.equal(label(qs.find((q) => q.id === "pct-hundred") as never), "$112.50");
});

test("global market: dominance, total, 24h; skipped near the edges", () => {
  const g = { totalMarketCapUsd: 3.1e12, btcDominance: 57.3, ethDominance: 11.2, change24h: -1.4, activeCryptos: 17000 };
  const qs = buildGlobalMarket(g, "2026-12-09T10:00:00Z");
  assert.equal(qs.find((q) => q.id === "global-dominance")!.answer, "more");
  assert.equal(label(qs.find((q) => q.id === "global-total") as never), "$3.10 trillion");
  assert.equal(qs.find((q) => q.id === "global-24h")!.answer, "down");
  for (const q of qs) assert.equal(q.data?.endpoint, "/global");
  const edge = buildGlobalMarket({ ...g, btcDominance: 50.5, change24h: 0.1 }, "x");
  assert.deepEqual(edge.map((q) => q.id), ["global-total"]);
});
