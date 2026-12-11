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

const DAY_MS = 86_400_000;
const H4 = 4 * 3_600_000;
export const RIVAL_QUESTIONS = 5;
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

type Candidate = { type: string; step: QuestionStep };

export function buildDailyRival(day: string, series: RivalSeries[]): DailyRival {
  const rnd = seeded(`soltopia-rival-${day}`);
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
          explain: `${s.coinName} opened yesterday at $${fmtPrice(last.o)} and closed at $${fmtPrice(last.c)} (${fmtPct(pct(last.o, last.c))}).`,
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
          explain: `On ${dateOf(week[w].t - 1)} it swung from $${fmtPrice(week[w].l)} to $${fmtPrice(week[w].h)}, the widest day of the week.`,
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
          explain: `It was ${s.coinName}: ${fmtPct(r.changePct)} over the week. Our rule: 5% or more with the line pointing the same way is a trend; within 2% is sideways.`,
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
          explain: `${bulls} green days and ${bears} red days.`,
          data: src(s),
        } satisfies ChoiceStep,
      });
    }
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
          explain: weekMove.map((x) => `${x.s.coinName} ${fmtPct(x.m)}`).join(" · ") + ".",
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
          explain: yMove.map((x) => `${x.s.coinName} ${fmtPct(x.m)}`).join(" · ") + ".",
          data: multi,
        } satisfies ChoiceStep,
      });
    }
  }

  // Pick up to 5, one per question type first, then fill; order from the seed.
  const picked: Candidate[] = [];
  const pool = shuffle(cands, rnd);
  for (const c of pool) if (picked.length < RIVAL_QUESTIONS && !picked.some((p) => p.type === c.type)) picked.push(c);
  for (const c of pool) if (picked.length < RIVAL_QUESTIONS && !picked.includes(c)) picked.push(c);
  const steps = shuffle(picked, rnd).map((c) => c.step);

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
