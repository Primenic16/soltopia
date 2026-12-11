// Builds the "Conquer" questions from real CoinGecko data.
// Pure functions: they take fetched data and return question steps whose
// answers are computed from that data. If the data doesn't give a clear,
// fair answer, the question is skipped rather than guessed.
import type { BarPickStep, ChoiceStep, ChartPickStep, DataSource, DataTable, FillStep, QuestionStep } from "../lesson/types";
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
  
  const sol = ok.find((r) => r.id === "solana");
  if (sol && Math.abs(sol.price_change_percentage_24h!) >= 0.05) {
    const up = sol.price_change_percentage_24h! > 0;
    out.push({
      kind: "fill",
      id: "pulse-sol-direction",
      phase: "conquer",
      prompt: "Solana, last 24 hours.",
      text: "The price went ___, so ___ pushed harder.",
      options: ["up", "down", "buyers", "sellers"],
      answer: up ? ["up", "buyers"] : ["down", "sellers"],
      explain: `Solana changed ${fmtPct(sol.price_change_percentage_24h!)} in 24 hours. ${up ? "The price went up, which means buyers pushed harder than sellers." : "The price went down, which means sellers pushed harder than buyers."}`,
      visual: { type: "line", unit: "$", points: [{ label: "24h ago", value: sol.current_price / (1 + sol.price_change_percentage_24h! / 100) }, { label: "Now", value: sol.current_price }], note: "24h ago is worked out from CoinGecko's 24h change." },
      data: src("/coins/markets", "solana", "Solana", fetchedAt),
    } satisfies FillStep);
  }

  if (ok.length >= 2) {
    const byMove = [...ok].sort((a, b) => Math.abs(b.price_change_percentage_24h!) - Math.abs(a.price_change_percentage_24h!));
    const gap = Math.abs(byMove[0].price_change_percentage_24h!) - Math.abs(byMove[1].price_change_percentage_24h!);
    if (gap >= 0.25) {
      const lines = ok.map((r) => `${r.name} ${fmtPct(r.price_change_percentage_24h!)}`).join(" · ");
      void lines;
      out.push({
        kind: "bar-pick",
        id: "pulse-biggest-move",
        phase: "conquer",
        prompt: "Tap the biggest 24h move, up or down.",
        bars: ok.map((r) => ({ label: r.name, value: r.price_change_percentage_24h!, display: fmtPct(r.price_change_percentage_24h!) })),
        answer: ok.indexOf(byMove[0]),
        explain: `${byMove[0].name} moved ${fmtPct(byMove[0].price_change_percentage_24h!)}, the biggest swing of these. We compare the size of the move, whether it went up or down.`,
        data,
      } satisfies BarPickStep);
    }

    const byVol = [...ok].sort((a, b) => b.total_volume - a.total_volume);
    if (byVol[0].total_volume >= byVol[1].total_volume * 1.1) {
      out.push({
        kind: "bar-pick",
        id: "pulse-most-volume",
        phase: "conquer",
        prompt: "Volume = money traded. Tap the most traded.",
        bars: ok.map((r) => ({ label: r.name, value: r.total_volume, display: bn(r.total_volume) })),
        answer: ok.indexOf(byVol[0]),
        explain: `${byVol[0].name} had about $${(byVol[0].total_volume / 1e9).toFixed(1)} billion traded in 24 hours, the most of these. Volume measures money traded, not the price.`,
        data,
      } satisfies BarPickStep);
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
      prompt: "The ringed candle is…",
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
      prompt: "Tap the tallest candle, wicks included.",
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
      prompt: "Most of these candles are…",
      chart: { candles: cs, illustration: false },
      choices: [
        { id: "bullish", label: "Mostly bullish" },
        { id: "bearish", label: "Mostly bearish" },
      ],
      answer: bulls > bears ? "bullish" : "bearish",
      explain: `${bulls} candles closed higher than they opened, and ${bears} closed lower. Green candles show buyers winning that period, and red ones show sellers winning.`,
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
      prompt: "Real coin, name hidden. Our rule: 5% or more up or down, with the line heading that way, is a trend; within 2% is sideways. The trend?",
      chart: { candles: s.candles, illustration: false, nameHidden: true },
      choices: [
        { id: "up", label: "Uptrend: ended 5% or more higher" },
        { id: "down", label: "Downtrend: ended 5% or more lower" },
        { id: "sideways", label: "Sideways: ended within 2% of the start" },
      ],
      answer: r.trend,
      explain: `It was ${s.coinName}: from $${fmtPrice(r.first)} to $${fmtPrice(r.last)} (${fmtPct(r.changePct)}). That counts as ${label}. Our rule says a move of 5% or more, with the line pointing the same way, is a trend. Within 2% is sideways.`,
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
      prompt: "Did it end higher or lower than it started?",
      chart: { candles: s.candles, illustration: false },
      choices: [
        { id: "higher", label: "Higher" },
        { id: "lower", label: "Lower" },
      ],
      answer: higher ? "higher" : "lower",
      explain: `The first candle opened at $${fmtPrice(r.first)} and the last one closed at $${fmtPrice(r.last)}. That is a change of ${fmtPct(r.changePct)} over the whole chart.`,
      data: src("/coins/{id}/ohlc", s.coin, s.coinName, s.fetchedAt, "1-day (built from 4-hour)"),
    } satisfies ChoiceStep);
  }
  return out;
}
