import { test } from "node:test";
import assert from "node:assert/strict";
import { bollinger, ema, macd, rsi, sma } from "../src/lib/market/indicators.ts";
import { pricesToCandles } from "../src/lib/market/timeframes.ts";

const close = (a: number, b: number) => Math.abs(a - b) < 1e-6;

test("SMA averages the last n values", () => {
  assert.deepEqual(sma([1, 2, 3, 4, 5], 3), [null, null, 2, 3, 4]);
});

test("EMA starts at the SMA, then weights new values by 2/(n+1)", () => {
  const e = ema([1, 2, 3, 4], 3);
  assert.deepEqual(e.slice(0, 3), [null, null, 2]);
  assert.ok(close(e[3]!, 4 * 0.5 + 2 * 0.5));
});

test("Bollinger bands are SMA ± 2 standard deviations", () => {
  const b = bollinger([2, 4, 4, 4, 5, 5, 7, 9], 8, 2);
  assert.ok(close(b.mid[7]!, 5));
  assert.ok(close(b.upper[7]!, 9));
  assert.ok(close(b.lower[7]!, 1));
});

test("RSI is 100 with only gains and about 50 when gains equal losses", () => {
  const up = Array.from({ length: 20 }, (_, i) => i);
  assert.equal(rsi(up, 14)[19], 100);
  const zig = Array.from({ length: 30 }, (_, i) => (i % 2 ? 11 : 10));
  assert.ok(Math.abs(rsi(zig, 14)[29]! - 50) < 5);
  assert.equal(rsi([1, 2, 3], 14)[2], null);
});

test("MACD histogram is line minus signal", () => {
  const v = Array.from({ length: 60 }, (_, i) => 100 + Math.sin(i / 4) * 5 + i * 0.2);
  const m = macd(v);
  assert.equal(m.line[24], null);
  assert.notEqual(m.line[25], null);
  assert.equal(m.signal[32], null);
  assert.ok(close(m.hist[59]!, m.line[59]! - m.signal[59]!));
});

test("prices become candles: first, highest, lowest, last price per window", () => {
  const m = 60_000;
  const pts: [number, number][] = [[0, 10], [5 * m, 12], [10 * m, 9], [15 * m, 11], [20 * m, 13]];
  const { candles, liveLast } = pricesToCandles(pts, 15 * m);
  assert.deepEqual(candles[0], { t: 15 * m, o: 10, h: 12, l: 9, c: 9 });
  assert.deepEqual(candles[1], { t: 30 * m, o: 11, h: 13, l: 11, c: 13 });
  assert.equal(liveLast, true);
});
