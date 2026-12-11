// Technical indicators for the pro chart. Pure maths on real candles; no data is made up.
// Each returns one value per candle, or null where there isn't enough history yet.
import type { Candle } from "./candles.ts";

export type Series = (number | null)[];

export function sma(values: number[], n: number): Series {
  const out: Series = [];
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= n) sum -= values[i - n];
    out.push(i >= n - 1 ? sum / n : null);
  }
  return out;
}

/** Exponential moving average, seeded with the simple average of the first n values. */
export function ema(values: number[], n: number): Series {
  const out: Series = [];
  const k = 2 / (n + 1);
  let prev: number | null = null;
  for (let i = 0; i < values.length; i++) {
    if (i < n - 1) out.push(null);
    else if (prev === null) {
      prev = values.slice(0, n).reduce((a, b) => a + b, 0) / n;
      out.push(prev);
    } else {
      prev = values[i] * k + prev * (1 - k);
      out.push(prev);
    }
  }
  return out;
}

/** Bollinger Bands: n-period SMA ± k standard deviations (population). */
export function bollinger(values: number[], n = 20, k = 2): { mid: Series; upper: Series; lower: Series } {
  const mid = sma(values, n);
  const upper: Series = [];
  const lower: Series = [];
  for (let i = 0; i < values.length; i++) {
    const m = mid[i];
    if (m === null) {
      upper.push(null);
      lower.push(null);
      continue;
    }
    const win = values.slice(i - n + 1, i + 1);
    const sd = Math.sqrt(win.reduce((a, v) => a + (v - m) ** 2, 0) / n);
    upper.push(m + k * sd);
    lower.push(m - k * sd);
  }
  return { mid, upper, lower };
}

/** RSI with Wilder's smoothing (the standard 14-period RSI). */
export function rsi(values: number[], n = 14): Series {
  const out: Series = values.map(() => null);
  if (values.length <= n) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= n; i++) {
    const d = values[i] - values[i - 1];
    if (d >= 0) gain += d;
    else loss -= d;
  }
  gain /= n;
  loss /= n;
  const val = () => (loss === 0 ? 100 : 100 - 100 / (1 + gain / loss));
  out[n] = val();
  for (let i = n + 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    gain = (gain * (n - 1) + Math.max(d, 0)) / n;
    loss = (loss * (n - 1) + Math.max(-d, 0)) / n;
    out[i] = val();
  }
  return out;
}

/** MACD (12, 26, 9): line = EMA12 − EMA26, signal = EMA9 of the line, histogram = line − signal. */
export function macd(values: number[], fast = 12, slow = 26, sig = 9): { line: Series; signal: Series; hist: Series } {
  const f = ema(values, fast);
  const s = ema(values, slow);
  const line: Series = values.map((_, i) => (f[i] !== null && s[i] !== null ? f[i]! - s[i]! : null));
  const start = line.findIndex((v) => v !== null);
  const signal: Series = values.map(() => null);
  if (start >= 0) {
    const tail = ema(line.slice(start) as number[], sig);
    tail.forEach((v, j) => (signal[start + j] = v));
  }
  const hist: Series = values.map((_, i) => (line[i] !== null && signal[i] !== null ? line[i]! - signal[i]! : null));
  return { line, signal, hist };
}

export const closes = (cs: Candle[]) => cs.map((c) => c.c);
