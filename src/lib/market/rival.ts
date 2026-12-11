// Daily Rival: one set of real-data questions per UTC day, the same for every
// player. Pure: takes fetched CoinGecko candles, returns questions + the rival.
//
// Determinism:
//  - Only complete daily candles that closed before 00:00 UTC of the rival day
//    are used, so fetching again later in the day gives the same numbers.
//  - Which questions appear, and the fictional rival's answers, come from a
//    random generator seeded with the date. No randomness from the clock.
import type { ChartPickStep, ChoiceStep, DataSource, QuestionStep } from "../lesson/types.ts";
import { clearlyWidest, fmtPct, fmtPrice, kindOf, readTrend, widestCandle, type Candle } from "./candles.ts";
import { combineByUtcDay } from "./challenges.ts";

export type RivalSeries = { coin: string; coinName: string; candles4h: Candle[]; fetchedAt: string };

export type DailyRival = {
  day: string;
  steps: QuestionStep[];
  /** The fictional rival's answers: true = rival got question i right. */
  rivalCorrect: boolean[];
  rivalScore: number;
  /** Date range the questions are drawn from, for the source line. */
  window: { from: string; to: string };
};

import { buildPool, type RivalMarket } from "./rivalPool.ts";

const DAY_MS = 86_400_000;
const H4 = 4 * 3_600_000;
export const RIVAL_QUESTIONS = 8;
const WEEK = 7;

/** Small, well-known seeded PRNG (mulberry32). */
export function seeded(seedText: string) {
  let h = 1779033703 ^ seedText.length;
  for (let i = 0; i < seedText.length; i++) {
    h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(xs: T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const dateOf = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Complete UTC daily candles that closed at or before the start of `day` (last `keep` days). */
export function dailyCandlesBefore(candles4h: Candle[], day: string, keep = 14): Candle[] {
  const dayStart = Date.parse(`${day}T00:00:00Z`);
  const closed = candles4h.filter((c) => c.t <= dayStart);
  return combineByUtcDay(closed, H4).filter((d) => d.t <= dayStart).slice(-keep);
}

type Candidate = { type: string; step: QuestionStep; world?: number };

/**
 * Today's Daily Rival for a player at `level` (1 to 6 = the worlds they've reached).
 * Questions come from real candles for 3 featured coins plus the top-50 pool
 * (rivalPool.ts); only templates from reached worlds are used, at least two
 * from the newest world, and no template used yesterday when there's choice.
 */
export function buildDailyRival(day: string, series: RivalSeries[], market?: RivalMarket, level = 6): DailyRival {
  const lv = Math.max(1, Math.min(6, Math.floor(level)));
  const rnd = seeded(market ? `soltopia-rival-${day}-L${lv}` : `soltopia-rival-${day}`);
  const daily = series
    .map((s) => ({ ...s, days: dailyCandlesBefore(s.candles4h, day) }))
    .filter((s) => s.days.length >= WEEK);
  const src = (s: { coin: string; coinName: string; fetchedAt: string }): DataSource => ({
    provider: "CoinGecko",
    endpoint: "/coins/{id}/ohlc",
    coin: s.coin,
    coinName: s.coinName,
    candleSize: "1-day UTC (built from 4-hour)",
    fetchedAt: s.fetchedAt,
  });
  const yesterday = dateOf(Date.parse(`${day}T00:00:00Z`) - DAY_MS);
  const cands: Candidate[] = [];
  const pct = (a: number, b: number) => ((b - a) / a) * 100;

  for (const s of daily) {
    const last = s.days[s.days.length - 1];
    const week = s.days.slice(-WEEK);
    // 1. Yesterday's candle direction (skip near-flat days)
    if (dateOf(last.t - 1) === yesterday && Math.abs(pct(last.o, last.c)) >= 0.1) {
      const up = kindOf(last) === "bullish";
      cands.push({
        type: "yday",
        step: {
          kind: "choice",
          id: `rival-yday-${s.coin}`,
          phase: "conquer",
          prompt: `Yesterday (UTC), did ${s.coinName} close higher or lower than it opened?`,
          choices: [
            { id: "higher", label: "Higher: a bullish day" },
            { id: "lower", label: "Lower: a bearish day" },
          ],
          answer: up ? "higher" : "lower",
          explain: `${s.coinName} opened yesterday at $${fmtPrice(last.o)} and closed at $${fmtPrice(last.c)}, a change of ${fmtPct(pct(last.o, last.c))}. ${up ? "Closing above the open makes it a bullish (green) day." : "Closing below the open makes it a bearish (red) day."}`,
          data: src(s),
        } satisfies ChoiceStep,
      });
    }
    // 2. Widest day of the week (chart-pick), only if clearly the widest
    const w = widestCandle(week);
    if (clearlyWidest(week, w, 0.15)) {
      cands.push({
        type: "widest",
        step: {
          kind: "chart-pick",
          id: `rival-widest-${s.coin}`,
          phase: "conquer",
          prompt: `${s.coinName}, last ${WEEK} days. Tap the day with the biggest range (high to low).`,
          chart: { candles: week, illustration: false },
          answer: w,
          explain: `On ${dateOf(week[w].t - 1)} it swung from $${fmtPrice(week[w].l)} to $${fmtPrice(week[w].h)}. That is the tallest candle of the week, from its lowest wick to its highest.`,
          data: src(s),
        } satisfies ChartPickStep,
      });
    }
    // 3. Week trend with the stated rule (skip unclear)
    const r = readTrend(week);
    if (r.trend !== "unclear") {
      cands.push({
        type: "trend",
        step: {
          kind: "choice",
          id: `rival-trend-${s.coin}`,
          phase: "conquer",
          prompt: `A real coin over the last ${WEEK} days, name hidden. What's the trend?`,
          chart: { candles: week, illustration: false, nameHidden: true },
          choices: [
            { id: "up", label: "Uptrend: ended 5% or more higher" },
            { id: "down", label: "Downtrend: ended 5% or more lower" },
            { id: "sideways", label: "Sideways: ended within 2% of the start" },
          ],
          answer: r.trend,
          explain: `The coin was ${s.coinName}, and it changed ${fmtPct(r.changePct)} over the week. Our rule says a move of 5% or more, with the line pointing the same way, is a trend. Within 2% is sideways.`,
          data: src(s),
        } satisfies ChoiceStep,
      });
    }
    // 4. Green vs red days in the week (clear majority only)
    const bulls = week.filter((c) => kindOf(c) === "bullish").length;
    const bears = week.filter((c) => kindOf(c) === "bearish").length;
    if (Math.abs(bulls - bears) >= 3) {
      cands.push({
        type: "count",
        step: {
          kind: "choice",
          id: `rival-count-${s.coin}`,
          phase: "conquer",
          prompt: `${s.coinName}, last ${WEEK} days. More green (bullish) days or more red (bearish) days?`,
          chart: { candles: week, illustration: false },
          choices: [
            { id: "bullish", label: "More green days" },
            { id: "bearish", label: "More red days" },
          ],
          answer: bulls > bears ? "bullish" : "bearish",
          explain: `There were ${bulls} green days and ${bears} red days. ${bulls > bears ? "More green days means buyers won most of the week." : "More red days means sellers won most of the week."}`,
          data: src(s),
        } satisfies ChoiceStep,
      });
    }
  }

  // 4b. More chart taps on the week: highest close, lowest low, biggest green body
  for (const s of daily) {
    const week = s.days.slice(-WEEK);
    const tap = (type: string, prompt: string, score: (c: Candle) => number, explain: (c: Candle) => string) => {
      const order = week.map((c, i) => ({ i, v: score(c) })).sort((a, b) => b.v - a.v);
      if (order[0].v === -Infinity || order[0].v - order[1].v < Math.abs(order[0].v) * 0.01) return;
      cands.push({ type, step: { kind: "chart-pick", id: `rival-${type}-${s.coin}`, phase: "conquer", prompt, chart: { candles: week, illustration: false }, answer: order[0].i, explain: explain(week[order[0].i]), data: src(s) } satisfies ChartPickStep });
    };
    tap("high-close", `${s.coinName}, last ${WEEK} days. Tap the day that closed highest.`, (c) => c.c, (c) => `${dateOf(c.t - 1)} closed at $${fmtPrice(c.c)}, the highest close of the week. Look at where each candle's body ends, not at the wicks.`);
    tap("low-low", `${s.coinName}, last ${WEEK} days. Tap the day that dipped lowest.`, (c) => -c.l, (c) => `On ${dateOf(c.t - 1)} the price touched $${fmtPrice(c.l)}, the lowest point of the week. The bottom of the lowest wick marks that low.`);
    tap("big-green", `${s.coinName}, last ${WEEK} days. Tap the biggest green (up) day.`, (c) => (c.c > c.o ? (c.c - c.o) / c.o : -Infinity), (c) => `On ${dateOf(c.t - 1)} the price rose from $${fmtPrice(c.o)} to $${fmtPrice(c.c)}. That makes it the biggest green body of the week.`);
  }

  // 5. Cross-coin questions
  if (daily.length >= 2) {
    const ids = daily.map((s) => s.coin).join(",");
    const names = daily.map((s) => s.coinName).join(", ");
    const multi = { provider: "CoinGecko" as const, endpoint: "/coins/{id}/ohlc", coin: ids, coinName: names, candleSize: "1-day UTC (built from 4-hour)", fetchedAt: daily[0].fetchedAt };
    const choices = daily.map((s) => ({ id: s.coin, label: s.coinName }));
    const weekMove = daily.map((s) => ({ s, m: pct(s.days[s.days.length - WEEK].o, s.days[s.days.length - 1].c) })).sort((a, b) => b.m - a.m);
    if (weekMove[0].m - weekMove[1].m >= 1) {
      cands.push({
        type: "best-week",
        step: {
          kind: "choice",
          id: "rival-best-week",
          phase: "conquer",
          prompt: `Over the last ${WEEK} days, which of these did best (gained the most, or lost the least)?`,
          choices,
          answer: weekMove[0].s.coin,
          explain: `${weekMove[0].s.coinName} did best this week. ` + weekMove.map((x) => `${x.s.coinName} changed ${fmtPct(x.m)}`).join(", ") + ". Doing best can also mean losing the least.",
          table: { columns: ["Coin", "7 days ago (open)", "Last close"], rows: daily.map((s) => ({ cells: [s.coinName, `$${fmtPrice(s.days[s.days.length - WEEK].o)}`, `$${fmtPrice(s.days[s.days.length - 1].c)}`] })), note: "Daily candles from CoinGecko. Work out each change." },
          data: multi,
        } satisfies ChoiceStep,
      });
    }
    const yMove = daily
      .filter((s) => dateOf(s.days[s.days.length - 1].t - 1) === yesterday)
      .map((s) => ({ s, m: pct(s.days[s.days.length - 1].o, s.days[s.days.length - 1].c) }))
      .sort((a, b) => Math.abs(b.m) - Math.abs(a.m));
    if (yMove.length >= 2 && Math.abs(yMove[0].m) - Math.abs(yMove[1].m) >= 0.5) {
      cands.push({
        type: "big-yday",
        step: {
          kind: "choice",
          id: "rival-big-yday",
          phase: "conquer",
          prompt: "Yesterday (UTC), which of these had the biggest move, up or down?",
          choices: yMove.map((x) => ({ id: x.s.coin, label: x.s.coinName })),
          answer: yMove[0].s.coin,
          explain: `${yMove[0].s.coinName} had the biggest move yesterday. ` + yMove.map((x) => `${x.s.coinName} changed ${fmtPct(x.m)}`).join(", ") + ". We compare the size of the move, up or down.",
          table: { columns: ["Coin", "Yesterday's open", "Yesterday's close"], rows: yMove.map((x) => ({ cells: [x.s.coinName, `$${fmtPrice(x.s.days[x.s.days.length - 1].o)}`, `$${fmtPrice(x.s.days[x.s.days.length - 1].c)}`] })), note: "UTC day, CoinGecko." },
          data: multi,
        } satisfies ChoiceStep,
      });
    }
  }

  // Candle questions are World 4 (Reading Charts). Add the top-50 pool, keep reached worlds only.
  const all: Candidate[] = [
    ...cands.map((c) => ({ ...c, type: `w4-c-${c.type}`, world: 4 })),
    ...(market ? buildPool(day, market).map((q) => ({ type: q.tpl, world: q.world, step: q.step })) : []),
  ];
  const eligible = market ? all.filter((c) => (c.world ?? 4) <= lv) : all;
  const steps = pickRival(day, lv, eligible, rnd).map((c) => c.step);

  // The fictional rival: a skill level for the day, then which questions it got right.
  const total = steps.length;
  const skill = 0.45 + rnd() * 0.45; // 45%..90%
  const rivalScore = total === 0 ? 0 : Math.max(1, Math.min(total, Math.round(total * skill)));
  const rightIdx = new Set(shuffle([...Array(total).keys()], rnd).slice(0, rivalScore));
  const allDays = daily.flatMap((s) => s.days.slice(-WEEK));
  return {
    day,
    steps,
    rivalCorrect: steps.map((_, i) => rightIdx.has(i)),
    rivalScore,
    window: allDays.length ? { from: dateOf(Math.min(...allDays.map((d) => d.t)) - DAY_MS), to: dateOf(Math.max(...allDays.map((d) => d.t)) - 1) } : { from: day, to: day },
  };
}

/**
 * Pick today's questions. Each reached world gets a quota (2 for the newest,
 * then round-robin across worlds, newest first). Within a world, templates sit
 * in a fixed shuffled ring per level, and each day takes the next slice of the
 * ring, so back-to-back days use different questions. Deterministic per day and level.
 */
export function pickRival(day: string, lv: number, cands: Candidate[], rnd: () => number): Candidate[] {
  if (!cands.length) return [];
  const dayNum = Math.floor(Date.parse(`${day}T00:00:00Z`) / DAY_MS);
  const byType = new Map<string, Candidate>();
  for (const c of shuffle(cands, rnd)) if (!byType.has(c.type)) byType.set(c.type, c);
  const worlds = [...new Set(cands.map((c) => c.world ?? 4))].sort((a, b) => b - a); // newest first
  const ring = new Map(worlds.map((w) => [w, shuffle([...byType.values()].filter((c) => (c.world ?? 4) === w).map((c) => c.type).sort(), seeded(`rival-ring-L${lv}-W${w}`))]));
  // Quotas: 2 for the newest world, then one each in turn until 8.
  const quota = new Map(worlds.map((w) => [w, 0]));
  const room = (w: number) => quota.get(w)! < ring.get(w)!.length;
  const total = () => [...quota.values()].reduce((a, b) => a + b, 0);
  for (let i = 0; i < 2 && room(worlds[0]); i++) quota.set(worlds[0], quota.get(worlds[0])! + 1);
  let grew = true;
  while (total() < RIVAL_QUESTIONS && grew) {
    grew = false;
    for (const w of worlds) if (total() < RIVAL_QUESTIONS && room(w)) { quota.set(w, quota.get(w)! + 1); grew = true; }
  }
  const picked: Candidate[] = [];
  for (const w of worlds) {
    const r = ring.get(w)!, q = quota.get(w)!;
    const start = (dayNum * q) % Math.max(1, r.length);
    for (let i = 0; i < q; i++) picked.push(byType.get(r[(start + i) % r.length])!);
  }
  // Last resort (very little data): a second question from the same template.
  for (const c of shuffle(cands, rnd)) if (picked.length < RIVAL_QUESTIONS && !picked.includes(c)) picked.push(c);
  return shuffle(picked, rnd);
}
