// Real-data "Conquer" questions from complete daily candles (built from real
// 4-hour CoinGecko OHLC) and from CoinGecko /global. Pure: answers come from the
// data, and a question is skipped when the data doesn't give a clear answer.
import type { ChoiceStep, DataSource, DataTable, QuestionStep } from "../lesson/types";
import type { Candle } from "./candles.ts";
import { fmtPct, fmtPrice } from "./candles.ts";

export type DailySeries = { coin: string; coinName: string; days: Candle[]; fetchedAt: string };
export type GlobalData = { totalMarketCapUsd: number; btcDominance: number; ethDominance: number | null; change24h: number | null; activeCryptos: number | null };

const src = (s: DailySeries): DataSource => ({
  provider: "CoinGecko",
  endpoint: "/coins/{id}/ohlc",
  coin: s.coin,
  coinName: s.coinName,
  candleSize: "1-day UTC (built from 4-hour)",
  fetchedAt: s.fetchedAt,
});
const usd = (v: number) => `$${fmtPrice(v)}`;
const fmtDay = (t: number) => new Date(t - 1).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const pct = (a: number, b: number) => ((b - a) / a) * 100;
/** Pick the series to ask about: the first one with enough days. */
const pick = (series: DailySeries[], need: number) => series.find((s) => s.days.length >= need);
/** Bar length 0..1 relative to the biggest value. */
const rel = (v: number, all: number[]) => { const m = Math.max(...all.map(Math.abs)); return m > 0 ? Math.abs(v) / m : 0; };

/** Support and resistance as the highest high and lowest low of the last 14 days. */
export function buildRangeFinder(series: DailySeries[]): QuestionStep[] {
  const s = pick(series, 10);
  if (!s) return [];
  const d = s.days.slice(-14);
  const hi = Math.max(...d.map((c) => c.h)), lo = Math.min(...d.map((c) => c.l));
  const hiDay = d.find((c) => c.h === hi)!, loDay = d.find((c) => c.l === lo)!;
  const last = d[d.length - 1];
  const out: QuestionStep[] = [];
  const span = `${fmtDay(d[0].t)} to ${fmtDay(last.t)} (UTC)`;
  if (hi > lo * 1.01) {
    out.push({
      kind: "choice",
      id: "range-top",
      phase: "conquer",
      prompt: `${s.coinName}, daily candles from ${span}. What was the highest price in that window, the level a resistance line would mark?`,
      choices: shuffle([
        { id: "hi", label: usd(hi) },
        { id: "lo", label: usd(lo) },
        { id: "close", label: usd(last.c) },
      ], hi),
      answer: "hi",
      explain: `The top was ${usd(hi)} on ${fmtDay(hiDay.t)}. The bottom was ${usd(lo)} on ${fmtDay(loDay.t)}. Those two levels frame the range.`,
      chart: { candles: d, illustration: false },
      data: src(s),
    } satisfies ChoiceStep);
    out.push({
      kind: "choice",
      id: "range-bottom",
      phase: "conquer",
      prompt: `Same ${s.coinName} window. What was the lowest price, the level a support line would mark?`,
      choices: shuffle([
        { id: "lo", label: usd(lo) },
        { id: "hi", label: usd(hi) },
        { id: "open", label: usd(d[0].o) },
      ], lo),
      answer: "lo",
      explain: `The bottom was ${usd(lo)} on ${fmtDay(loDay.t)}. Support is just where buyers stepped in before; it can break.`,
      chart: { candles: d, illustration: false },
      data: src(s),
    } satisfies ChoiceStep);
    // Where in the range did it close? Only ask outside the blurry middle.
    const pos = (last.c - lo) / (hi - lo);
    if (pos >= 0.7 || pos <= 0.3) {
      const top = pos >= 0.7;
      out.push({
        kind: "choice",
        id: "range-where",
        phase: "conquer",
        prompt: `The last close was ${usd(last.c)}. In the ${usd(lo)}–${usd(hi)} range, is that near the top (resistance) or near the bottom (support)?`,
        choices: [
          { id: "top", label: "Near the top, close to resistance" },
          { id: "bottom", label: "Near the bottom, close to support" },
        ],
        answer: top ? "top" : "bottom",
        explain: `It sits ${Math.round(pos * 100)}% of the way up the range. Being near a level says where price is, not where it goes next.`,
        data: src(s),
      } satisfies ChoiceStep);
    }
  }
  return out;
}

/** 7-day simple moving average of daily closes vs the latest close. */
export function buildMovingAverage(series: DailySeries[]): QuestionStep[] {
  const s = pick(series, 9);
  if (!s) return [];
  const d = s.days;
  const ma = (end: number) => d.slice(end - 7, end).reduce((a, c) => a + c.c, 0) / 7;
  const now = ma(d.length), before = ma(d.length - 1);
  const last = d[d.length - 1];
  const out: QuestionStep[] = [];
  const gap = pct(now, last.c);
  if (Math.abs(gap) >= 0.5) {
    out.push({
      kind: "choice",
      id: "ma-above",
      phase: "conquer",
      prompt: `${s.coinName}'s average close over the last 7 days was ${usd(now)}. The latest daily close was ${usd(last.c)}. Is price above or below its 7-day average?`,
      choices: [
        { id: "above", label: "Above the average" },
        { id: "below", label: "Below the average" },
      ],
      answer: gap > 0 ? "above" : "below",
      explain: `${usd(last.c)} is ${fmtPct(gap)} versus the 7-day average of ${usd(now)}. The average smooths out the daily noise.`,
      data: src(s),
    } satisfies ChoiceStep);
  }
  const slope = pct(before, now);
  if (Math.abs(slope) >= 0.3) {
    out.push({
      kind: "choice",
      id: "ma-slope",
      phase: "conquer",
      prompt: `Yesterday ${s.coinName}'s 7-day average was ${usd(before)}. Today it's ${usd(now)}. Is the average rising or falling?`,
      choices: [
        { id: "rising", label: "Rising" },
        { id: "falling", label: "Falling" },
      ],
      answer: slope > 0 ? "rising" : "falling",
      explain: `It moved ${fmtPct(slope)}. A rising average means recent closes are higher than the ones dropping out of the window. It describes the past, not the future.`,
      data: src(s),
    } satisfies ChoiceStep);
  }
  return out;
}

/** Average daily range (high to low, as % of the open) over 14 days, per coin. */
export function buildVolatilityCheck(series: DailySeries[]): QuestionStep[] {
  const rows = series
    .filter((s) => s.days.length >= 10)
    .map((s) => {
      const d = s.days.slice(-14);
      const avg = d.reduce((a, c) => a + ((c.h - c.l) / c.o) * 100, 0) / d.length;
      const max = Math.max(...d.map((c) => ((c.h - c.l) / c.o) * 100));
      return { s, avg, max, n: d.length };
    });
  const out: QuestionStep[] = [];
  if (rows.length >= 2) {
    const by = [...rows].sort((a, b) => b.avg - a.avg);
    if (by[0].avg >= by[1].avg * 1.1) {
      out.push({
        kind: "choice",
        id: "vol-most",
        phase: "conquer",
        prompt: `Over the last ${by[0].n} days, which of these had the biggest average daily swing (high to low)?`,
        choices: rows.map((r) => ({ id: r.s.coin, label: r.s.coinName })),
        answer: by[0].s.coin,
        explain: `${by.map((r) => `${r.s.coinName} ${r.avg.toFixed(1)}%`).join(" · ")} average daily range. Bigger swings mean more risk in both directions.`,
        table: { columns: ["Coin", "Average daily swing"], rows: rows.map((r) => ({ cells: [r.s.coinName, `${r.avg.toFixed(1)}%`], bar: rel(r.avg, rows.map((x) => x.avg)) })), note: `Daily swing = (high − low) ÷ open, averaged over the last ${rows[0].n} UTC days.` } satisfies DataTable,
        data: { ...src(by[0].s), coin: rows.map((r) => r.s.coin).join(","), coinName: rows.map((r) => r.s.coinName).join(", ") },
      } satisfies ChoiceStep);
    }
  }
  const sol = rows.find((r) => r.s.coin === "solana") ?? rows[0];
  const swingTable = (r: (typeof rows)[number]): DataTable => {
    const d = r.s.days.slice(-14);
    const sw = d.map((c) => ((c.h - c.l) / c.o) * 100);
    return {
      columns: [`${r.s.coinName}, day`, "High", "Low", "Swing"],
      rows: d.map((c, i) => ({ cells: [fmtDay(c.t), usd(c.h), usd(c.l), `${sw[i].toFixed(1)}%`], bar: sw[i] / Math.max(...sw) })),
      note: "Swing = (high − low) ÷ open. Bars show the swing.",
    };
  };
  if (sol) {
    const buckets = [
      { id: "lt1", label: "Less than 1%", lo: 0, hi: 1 },
      { id: "1to3", label: "1% to 3%", lo: 1, hi: 3 },
      { id: "3to8", label: "3% to 8%", lo: 3, hi: 8 },
      { id: "gt8", label: "More than 8%", lo: 8, hi: 1000 },
    ];
    const hit = buckets.find((b) => sol.avg >= b.lo && sol.avg < b.hi)!;
    if (buckets.every((b) => Math.abs(sol.avg - b.lo) > 0.2 && Math.abs(sol.avg - b.hi) > 0.2)) {
      out.push({
        kind: "choice",
        id: "vol-typical",
        phase: "conquer",
        prompt: `On a typical day over the last ${sol.n} days, how far apart were ${sol.s.coinName}'s daily high and low?`,
        choices: buckets.map(({ id, label }) => ({ id, label })),
        answer: hit.id,
        explain: `The average daily range was ${sol.avg.toFixed(1)}% of the price; the widest day was ${sol.max.toFixed(1)}%. Compare: a savings account doesn't move like that in a year.`,
        table: swingTable(sol),
        data: src(sol.s),
      } satisfies ChoiceStep);
    }
    const wide = [
      { id: "w5", label: "Less than 5%", lo: 0, hi: 5 },
      { id: "w10", label: "5% to 10%", lo: 5, hi: 10 },
      { id: "w20", label: "10% to 20%", lo: 10, hi: 20 },
      { id: "w99", label: "More than 20%", lo: 20, hi: 1000 },
    ];
    const w = wide.find((b) => sol.max >= b.lo && sol.max < b.hi)!;
    if (wide.every((b) => Math.abs(sol.max - b.lo) > 0.3 && Math.abs(sol.max - b.hi) > 0.3)) {
      out.push({
        kind: "choice",
        id: "vol-widest",
        phase: "conquer",
        prompt: `And ${sol.s.coinName}'s single wildest day in those ${sol.n} days: how far apart were its high and low?`,
        choices: wide.map(({ id, label }) => ({ id, label })),
        answer: w.id,
        explain: `The widest day swung ${sol.max.toFixed(1)}% from low to high, against a typical ${sol.avg.toFixed(1)}%. Calm stretches can be broken by one wild day.`,
        table: swingTable(sol),
        data: src(sol.s),
      } satisfies ChoiceStep);
    }
  }
  return out;
}

/** 7-day change from daily closes, plus hypothetical "what would $100 have become". */
export function buildPercentChange(series: DailySeries[]): QuestionStep[] {
  const s = pick(series, 8);
  if (!s) return [];
  const d = s.days;
  const from = d[d.length - 8], to = d[d.length - 1];
  const ch = pct(from.c, to.c);
  const out: QuestionStep[] = [];
  const buckets = [
    { id: "bigdown", label: "Down more than 10%", lo: -1000, hi: -10 },
    { id: "down", label: "Down 0–10%", lo: -10, hi: 0 },
    { id: "up", label: "Up 0–10%", lo: 0, hi: 10 },
    { id: "bigup", label: "Up more than 10%", lo: 10, hi: 1000 },
  ];
  const hit = buckets.find((b) => ch >= b.lo && ch < b.hi)!;
  if (buckets.every((b) => Math.abs(ch - b.lo) > 0.3 && Math.abs(ch - b.hi) > 0.3)) {
    out.push({
      kind: "choice",
      id: "pct-week",
      phase: "conquer",
      prompt: `${s.coinName} closed at ${usd(from.c)} on ${fmtDay(from.t)} and at ${usd(to.c)} on ${fmtDay(to.t)} (UTC). What was the change over those 7 days?`,
      choices: buckets.map(({ id, label }) => ({ id, label })),
      answer: hit.id,
      explain: `(${usd(to.c)} − ${usd(from.c)}) ÷ ${usd(from.c)} = ${fmtPct(ch)}. Percent change lets you compare coins with very different prices.`,
      data: src(s),
    } satisfies ChoiceStep);
  }
  if (Math.abs(ch) >= 0.5) {
    const v = 100 * (1 + ch / 100);
    const wrong = 100 * (1 - ch / 100);
    out.push({
      kind: "choice",
      id: "pct-hundred",
      phase: "conquer",
      prompt: `Hypothetical maths, not advice: $100 of ${s.coinName} at the ${fmtDay(from.t)} close. What was it worth at the ${fmtDay(to.t)} close (before any fees)?`,
      choices: shuffle([
        { id: "right", label: `$${v.toFixed(2)}` },
        { id: "flip", label: `$${wrong.toFixed(2)}` },
        { id: "same", label: "$100.00" },
      ], v),
      answer: "right",
      explain: `$100 × (1 ${ch >= 0 ? "+" : "−"} ${Math.abs(ch).toFixed(2)}%) = $${v.toFixed(2)}. Real trades would also pay fees, which shrink the result.`,
      data: src(s),
    } satisfies ChoiceStep);
  }
  return out;
}

/** The whole market from CoinGecko /global. */
export function buildGlobalMarket(g: GlobalData, fetchedAt: string): QuestionStep[] {
  const data: DataSource = { provider: "CoinGecko", endpoint: "/global", coin: "global", coinName: "Whole crypto market", fetchedAt };
  const tn = (v: number) => (v >= 1e12 ? `$${(v / 1e12).toFixed(2)} trillion` : v >= 1e9 ? `$${(v / 1e9).toFixed(1)} billion` : `$${(v / 1e6).toFixed(0)} million`);
  const T = g.totalMarketCapUsd;
  const out: QuestionStep[] = [];
  if (Number.isFinite(g.btcDominance) && Math.abs(g.btcDominance - 50) >= 2) {
    const more = g.btcDominance > 50;
    out.push({
      kind: "choice",
      id: "global-dominance",
      phase: "conquer",
      prompt: "Bitcoin dominance is Bitcoin's share of the whole crypto market's value. Right now, is Bitcoin more or less than half of it?",
      choices: [
        { id: "more", label: "More than half" },
        { id: "less", label: "Less than half" },
      ],
      answer: more ? "more" : "less",
      explain: `Bitcoin dominance is ${g.btcDominance.toFixed(1)}%${g.ethDominance ? `; Ethereum is ${g.ethDominance.toFixed(1)}%` : ""}. Thousands of other coins share the rest.`,
      table: { columns: ["Value", "Market cap"], rows: [{ cells: ["Whole crypto market", tn(T)], bar: 1 }, { cells: ["Bitcoin", tn((T * g.btcDominance) / 100)], bar: g.btcDominance / 100 }], note: "From CoinGecko /global." } satisfies DataTable,
      data,
    } satisfies ChoiceStep);
  }
  if (Number.isFinite(g.totalMarketCapUsd) && g.totalMarketCapUsd > 0) {
    const t = g.totalMarketCapUsd;
    const opts = [t / 1000, t, t * 1000];
    const fmt = (v: number) => (v >= 1e12 ? `$${(v / 1e12).toFixed(2)} trillion` : v >= 1e9 ? `$${(v / 1e9).toFixed(1)} billion` : `$${(v / 1e6).toFixed(0)} million`);
    out.push({
      kind: "choice",
      id: "global-total",
      phase: "conquer",
      prompt: "Roughly how much is the whole crypto market worth right now (total market cap)?",
      choices: shuffle(opts.map((v, i) => ({ id: ["small", "right", "huge"][i], label: fmt(v) })), t),
      answer: "right",
      explain: `CoinGecko puts it at ${fmt(t)}${g.activeCryptos ? `, across ${g.activeCryptos.toLocaleString("en-US")} tracked cryptocurrencies` : ""}.`,
      table: { columns: ["Part of the market", "Market cap"], rows: [{ cells: ["Bitcoin", tn((t * g.btcDominance) / 100)], bar: g.btcDominance / 100 }, ...(g.ethDominance ? [{ cells: ["Ethereum", tn((t * g.ethDominance) / 100)], bar: g.ethDominance / 100 }] : []), { cells: ["All other coins", tn((t * (100 - g.btcDominance - (g.ethDominance ?? 0))) / 100)], bar: (100 - g.btcDominance - (g.ethDominance ?? 0)) / 100 }], note: "Add the parts to get the whole market." } satisfies DataTable,
      data,
    } satisfies ChoiceStep);
  }
  if (g.change24h !== null && Math.abs(g.change24h) >= 0.2) {
    out.push({
      kind: "choice",
      id: "global-24h",
      phase: "conquer",
      prompt: "Over the last 24 hours, did the whole crypto market's value go up or down?",
      choices: [
        { id: "up", label: "Up" },
        { id: "down", label: "Down" },
      ],
      answer: g.change24h > 0 ? "up" : "down",
      explain: `Total market cap changed ${fmtPct(g.change24h)} in 24 hours. When most coins move the same way, the whole market moves.`,
      table: { columns: ["Whole crypto market", "Market cap"], rows: [{ cells: ["24 hours ago", tn(T / (1 + g.change24h! / 100))] }, { cells: ["Now", tn(T)] }], note: "24 hours ago is worked out from CoinGecko's 24h change." } satisfies DataTable,
      data,
    } satisfies ChoiceStep);
  }
  return out;
}

/** Deterministic order from a data value, so the right option moves around. */
function shuffle<T extends { label: string }>(all: T[], seedValue: number): T[] {
  // The right answer comes first in every call: drop any later option that prints the same.
  const items = all.filter((c, i) => all.findIndex((x) => x.label === c.label) === i);
  const k = Math.floor(Math.abs(seedValue) * 100) % items.length;
  return [...items.slice(k), ...items.slice(0, k)];
}
