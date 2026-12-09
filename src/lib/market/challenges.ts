// Builds the "Conquer" questions from real CoinGecko data.
// Pure functions: they take fetched data and return question steps whose
// answers are computed from that data. If the data doesn't give a clear,
// fair answer, the question is skipped rather than guessed.
import type { ChoiceStep, ChartPickStep, DataSource, DataTable, QuestionStep } from "../lesson/types";
import {
  clearlyWidest,
  fmtPct,
  fmtPrice,
  kindOf,
  range,
  readTrend,
  widestCandle,
  type Candle,
} from "./candles.ts";

export type MarketPulseRow = {
  id: string;
  name: string;
  symbol: string;
  current_price: number;
  total_volume: number;
  price_change_percentage_24h: number | null;
};

const src = (endpoint: string, coin: string, coinName: string, fetchedAt: string, candleSize?: string): DataSource => ({
  provider: "CoinGecko",
  endpoint,
  coin,
  coinName,
  fetchedAt,
  ...(candleSize ? { candleSize } : {}),
});

/** Bar length 0..1 relative to the biggest value. */
const rel = (v: number, all: number[]) => { const m = Math.max(...all.map(Math.abs)); return m > 0 ? Math.abs(v) / m : 0; };
const bn = (v: number) => (v >= 1e9 ? `$${(v / 1e9).toFixed(1)} billion` : `$${(v / 1e6).toFixed(0)} million`);

/** Mission 1: supply, demand and price movements, using today's 24h numbers. */
export function buildMarketPulse(rows: MarketPulseRow[], fetchedAt: string): QuestionStep[] {
  const ok = rows.filter((r) => r.price_change_percentage_24h !== null && Number.isFinite(r.price_change_percentage_24h));
  const out: QuestionStep[] = [];
  const data = src("/coins/markets", ok.map((r) => r.id).join(","), ok.map((r) => r.name).join(", "), fetchedAt);
  const choices = ok.map((r) => ({ id: r.id, label: r.name }));

  const sol = ok.find((r) => r.id === "solana");
  if (sol && Math.abs(sol.price_change_percentage_24h!) >= 0.05) {
    const up = sol.price_change_percentage_24h! > 0;
    out.push({
      kind: "choice",
      id: "pulse-sol-direction",
      phase: "conquer",
      prompt: `Live check: Solana costs $${fmtPrice(sol.current_price)} right now. Compared with 24 hours ago, is that higher or lower?`,
      choices: [
        { id: "higher", label: "Higher: buyers pushed harder" },
        { id: "lower", label: "Lower: sellers pushed harder" },
      ],
      answer: up ? "higher" : "lower",
      explain: `Solana moved ${fmtPct(sol.price_change_percentage_24h!)} in 24 hours. ${up ? "More demand than supply at the old price, so price rose." : "More supply than demand at the old price, so price fell."}`,
      table: { columns: ["Solana", "Price"], rows: [{ cells: ["24 hours ago", `$${fmtPrice(sol.current_price / (1 + sol.price_change_percentage_24h! / 100))}`] }, { cells: ["Now", `$${fmtPrice(sol.current_price)}`] }], note: "24 hours ago is worked out from CoinGecko's 24h change." } satisfies DataTable,
      data: src("/coins/markets", "solana", "Solana", fetchedAt),
    } satisfies ChoiceStep);
  }

  if (ok.length >= 2) {
    const byMove = [...ok].sort((a, b) => Math.abs(b.price_change_percentage_24h!) - Math.abs(a.price_change_percentage_24h!));
    const gap = Math.abs(byMove[0].price_change_percentage_24h!) - Math.abs(byMove[1].price_change_percentage_24h!);
    if (gap >= 0.25) {
      const lines = ok.map((r) => `${r.name} ${fmtPct(r.price_change_percentage_24h!)}`).join(" · ");
      out.push({
        kind: "choice",
        id: "pulse-biggest-move",
        phase: "conquer",
        prompt: "Which of these had the biggest price move in the last 24 hours, up or down?",
        choices,
        answer: byMove[0].id,
        explain: `${lines}. The biggest swing was ${byMove[0].name}.`,
        table: { columns: ["Coin", "Price", "24h change"], rows: ok.map((r) => ({ cells: [r.name, `$${fmtPrice(r.current_price)}`, fmtPct(r.price_change_percentage_24h!)], bar: rel(r.price_change_percentage_24h!, ok.map((x) => x.price_change_percentage_24h!)) })), note: "Bars show the size of the move, up or down." } satisfies DataTable,
        data,
      } satisfies ChoiceStep);
    }

    const byVol = [...ok].sort((a, b) => b.total_volume - a.total_volume);
    if (byVol[0].total_volume >= byVol[1].total_volume * 1.1) {
      out.push({
        kind: "choice",
        id: "pulse-most-volume",
        phase: "conquer",
        prompt: "Volume is how much was traded. Which of these was traded the most in the last 24 hours?",
        choices,
        answer: byVol[0].id,
        explain: `${byVol[0].name} had about $${(byVol[0].total_volume / 1e9).toFixed(1)} billion in 24h volume, the most of the three.`,
        table: { columns: ["Coin", "Traded, 24h"], rows: ok.map((r) => ({ cells: [r.name, bn(r.total_volume)], bar: rel(r.total_volume, ok.map((x) => x.total_volume)) })), note: "24-hour trading volume in US dollars." } satisfies DataTable,
        data,
      } satisfies ChoiceStep);
    }
  }
  return out;
}

/**
 * Mission 2: read real candles. Uses the last complete candles (the newest
 * one from CoinGecko may still be forming, so it is dropped).
 */
export function buildCandleReader(all: Candle[], coin: string, coinName: string, fetchedAt: string, candleSize: string, count = 12): QuestionStep[] {
  const cs = all.slice(0, -1).slice(-count);
  if (cs.length < 6) return [];
  const data = src("/coins/{id}/ohlc", coin, coinName, fetchedAt, candleSize);
  const out: QuestionStep[] = [];

  // A candle with a clear body (at least 30% of its range), newest first.
  let pick = -1;
  for (let i = cs.length - 1; i >= 0; i--) {
    const c = cs[i];
    if (kindOf(c) !== "flat" && range(c) > 0 && Math.abs(c.c - c.o) / range(c) >= 0.3) {
      pick = i;
      break;
    }
  }
  if (pick >= 0) {
    const c = cs[pick];
    const bull = kindOf(c) === "bullish";
    out.push({
      kind: "choice",
      id: "candle-kind",
      phase: "conquer",
      prompt: `These are real ${candleSize} candles for a coin. Is the ringed candle bullish or bearish?`,
      chart: { candles: cs, highlight: pick, illustration: false },
      choices: [
        { id: "bullish", label: "Bullish: it closed above its open" },
        { id: "bearish", label: "Bearish: it closed below its open" },
      ],
      answer: bull ? "bullish" : "bearish",
      explain: `It opened at $${fmtPrice(c.o)} and closed at $${fmtPrice(c.c)}, so it is ${bull ? "bullish (green)" : "bearish (red)"}.`,
      data,
    } satisfies ChoiceStep);
  }

  const w = widestCandle(cs);
  if (clearlyWidest(cs, w)) {
    out.push({
      kind: "chart-pick",
      id: "candle-widest",
      phase: "conquer",
      prompt: "Tap the candle with the biggest range: the longest distance from its high to its low, wicks included.",
      chart: { candles: cs, illustration: false },
      answer: w,
      explain: `That candle went from $${fmtPrice(cs[w].l)} to $${fmtPrice(cs[w].h)}, the widest swing on this chart.`,
      data,
    } satisfies ChartPickStep);
  }

  const bulls = cs.filter((c) => kindOf(c) === "bullish").length;
  const bears = cs.filter((c) => kindOf(c) === "bearish").length;
  if (Math.abs(bulls - bears) >= 3) {
    out.push({
      kind: "choice",
      id: "candle-majority",
      phase: "conquer",
      prompt: `Look at all ${cs.length} candles. Were most of them bullish or bearish?`,
      chart: { candles: cs, illustration: false },
      choices: [
        { id: "bullish", label: "Mostly bullish" },
        { id: "bearish", label: "Mostly bearish" },
      ],
      answer: bulls > bears ? "bullish" : "bearish",
      explain: `${bulls} closed higher than they opened and ${bears} closed lower.`,
      data,
    } satisfies ChoiceStep);
  }
  return out;
}

/** Combines consecutive candles into bigger ones (exact: first open, max high, min low, last close). */
export function combineByUtcDay(cs: Candle[], candleMs: number): Candle[] {
  const days = new Map<string, Candle[]>();
  for (const c of cs) {
    const key = new Date(c.t - candleMs).toISOString().slice(0, 10);
    days.set(key, [...(days.get(key) ?? []), c]);
  }
  const perDay = Math.round(86_400_000 / candleMs);
  return [...days.values()]
    .filter((g) => g.length === perDay) // only whole days, so every daily candle is exact
    .map((g) => ({ t: g[g.length - 1].t, o: g[0].o, h: Math.max(...g.map((c) => c.h)), l: Math.min(...g.map((c) => c.l)), c: g[g.length - 1].c }));
}

export type TrendSeries = { coin: string; coinName: string; candles: Candle[]; fetchedAt: string };

/** Mission 3: read the trend of a real 30-day chart. */
export function buildTrendSpotter(series: TrendSeries[]): QuestionStep[] {
  const out: QuestionStep[] = [];
  const usable = series.filter((s) => s.candles.length >= 10);
  if (usable.length === 0) return out;

  const clear = usable.map((s) => ({ s, r: readTrend(s.candles) })).find((x) => x.r.trend !== "unclear");
  if (clear) {
    const { s, r } = clear;
    const label = { up: "an uptrend", down: "a downtrend", sideways: "sideways (no clear trend)" }[r.trend as "up" | "down" | "sideways"];
    out.push({
      kind: "choice",
      id: "trend-read",
      phase: "conquer",
      prompt: `A real coin over the last ${s.candles.length} days, coin name hidden. What is the trend?`,
      chart: { candles: s.candles, illustration: false },
      choices: [
        { id: "up", label: "Uptrend: higher highs and higher lows" },
        { id: "down", label: "Downtrend: lower highs and lower lows" },
        { id: "sideways", label: "Sideways: stuck in a range" },
      ],
      answer: r.trend,
      explain: `It was ${s.coinName}: from $${fmtPrice(r.first)} to $${fmtPrice(r.last)} (${fmtPct(r.changePct)}). That counts as ${label}. Our rule: a move of 5% or more with the line pointing the same way is a trend; within 2% is sideways.`,
      data: src("/coins/{id}/ohlc", s.coin, s.coinName, s.fetchedAt, "1-day (built from 4-hour)"),
    } satisfies ChoiceStep);
  }

  const s = clear?.s ?? usable[0];
  const r = readTrend(s.candles);
  if (r.first !== r.last) {
    const higher = r.last > r.first;
    out.push({
      kind: "choice",
      id: "trend-end-vs-start",
      phase: "conquer",
      prompt: "On this chart, did the price end higher or lower than where it started?",
      chart: { candles: s.candles, illustration: false },
      choices: [
        { id: "higher", label: "Higher" },
        { id: "lower", label: "Lower" },
      ],
      answer: higher ? "higher" : "lower",
      explain: `First open $${fmtPrice(r.first)}, last close $${fmtPrice(r.last)}: ${fmtPct(r.changePct)}.`,
      data: src("/coins/{id}/ohlc", s.coin, s.coinName, s.fetchedAt, "1-day (built from 4-hour)"),
    } satisfies ChoiceStep);
  }
  return out;
}
