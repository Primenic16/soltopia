// Arena (owner 2026-12-13): a timed quiz battle. "You can fight against the 6 world mentors as soon as
// you unlock them", "you have 10 secs to give an answer", "when you win, you earn $TOPIA", "beating them
// unlocks $Topia and special gear that boosts your $TOPIA earnings". Plan: notes ARENA_PLAN.md.
// Scoring: faster right answers score more (lead's reading of the owner; being confirmed).
// Mentor fights run on this device, like missions. Player-vs-player (later) is scored on the server.
import { grant, readTopia, type TopiaState } from "./topia.ts";

/** Shows the Arena in the nav. Off until the owner has seen it; /play/arena works either way. */
export const ARENA_READY = false;

export const ARENA = {
  questions: 7,
  secondsPerQuestion: 10,
  /** Points for a right answer with the whole 10 s left; shrinks with time, never below `minPoints`. */
  maxPoints: 1000,
  minPoints: 100,
  firstWin: 150,
  rematchWin: 20,
  rematchPaidPerDay: 3,
} as const;

/** Points for one answer: 0 if wrong or out of time; otherwise more the faster it came. */
export function points(correct: boolean, msUsed: number): number {
  const limit = ARENA.secondsPerQuestion * 1000;
  if (!correct || msUsed >= limit) return 0;
  const left = (limit - Math.max(0, msUsed)) / limit;
  return Math.max(ARENA.minPoints, Math.round(ARENA.maxPoints * left));
}

/** How a mentor plays: chance of a right answer, and how many seconds they usually take. */
export type BotProfile = { accuracy: number; fastS: number; slowS: number };

/** Gear a mentor drops on your first win against them. Placeholder names and boosts until the designer's gear lands. */
export type Gear = { id: string; name: string; boostPct: number; what: string };

export type ArenaMentor = { world: string; bot: BotProfile; gear: Gear };

/** One per world, in campaign order: each later mentor is sharper and quicker. */
export const ARENA_MENTORS: ArenaMentor[] = [
  { world: "crypto-basics", bot: { accuracy: 0.55, fastS: 5, slowS: 9 }, gear: { id: "gear:crypto-basics", name: "Ellie's sketch pin", boostPct: 5, what: "+5% $TOPIA from missions" } },
  { world: "wallets-safety", bot: { accuracy: 0.62, fastS: 4.5, slowS: 8.5 }, gear: { id: "gear:wallets-safety", name: "Bernie's whistle", boostPct: 5, what: "+5% $TOPIA from missions" } },
  { world: "market-fundamentals", bot: { accuracy: 0.68, fastS: 4, slowS: 8 }, gear: { id: "gear:market-fundamentals", name: "Ali's lucky hook", boostPct: 6, what: "+6% $TOPIA from missions" } },
  { world: "reading-charts", bot: { accuracy: 0.74, fastS: 3.5, slowS: 7.5 }, gear: { id: "gear:reading-charts", name: "Kim's set square", boostPct: 7, what: "+7% $TOPIA from missions" } },
  { world: "risk-strategy", bot: { accuracy: 0.8, fastS: 3, slowS: 7 }, gear: { id: "gear:risk-strategy", name: "Paul's queen", boostPct: 8, what: "+8% $TOPIA from missions" } },
  { world: "solana-onchain", bot: { accuracy: 0.86, fastS: 2.5, slowS: 6 }, gear: { id: "gear:solana-onchain", name: "Ravi's explorer badge", boostPct: 10, what: "+10% $TOPIA from missions" } },
];

export const arenaMentor = (world: string) => ARENA_MENTORS.find((m) => m.world === world);
export const gearById = (id: string) => ARENA_MENTORS.find((m) => m.gear.id === id)?.gear;

/** Small seeded random (mulberry32), so a match replays the same way for tests. */
export function seeded(seedText: string) {
  let a = 2166136261;
  for (const ch of seedText) a = Math.imul(a ^ ch.charCodeAt(0), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The mentor's answer to one question: right or not, and how long they took. */
export function botAnswer(bot: BotProfile, rand: () => number): { correct: boolean; ms: number } {
  const correct = rand() < bot.accuracy;
  const s = bot.fastS + (bot.slowS - bot.fastS) * rand();
  return { correct, ms: Math.round(s * 1000) };
}

/** Arena record kept with $TOPIA. Gear owned lives in TopiaState.owned (gear:<world>). */
export type ArenaState = { wins: number; losses: number; draws: number; gear?: string; paid?: { day: string; n: number } };

export const readArena = (t: TopiaState): ArenaState => ({ wins: 0, losses: 0, draws: 0, ...(t.arena ?? {}) });

export type ArenaOutcome = "win" | "loss" | "draw";
export const outcomeOf = (you: number, them: number): ArenaOutcome => (you > them ? "win" : you < them ? "loss" : "draw");

export type ArenaAward = { topia: number; gear: Gear | null; firstWin: boolean; capped: boolean };

/**
 * Records a mentor fight. First win: ARENA.firstWin $TOPIA plus the mentor's gear (equipped if none is).
 * Later wins: ARENA.rematchWin, paid up to ARENA.rematchPaidPerDay times a day. Losses and draws pay nothing.
 */
export function applyMentorFight(t0: TopiaState, world: string, outcome: ArenaOutcome, today: string, now: Date): { state: TopiaState; award: ArenaAward } {
  const t = readTopia(t0);
  const a = readArena(t);
  const m = arenaMentor(world);
  const tally: ArenaState = { ...a, wins: a.wins + (outcome === "win" ? 1 : 0), losses: a.losses + (outcome === "loss" ? 1 : 0), draws: a.draws + (outcome === "draw" ? 1 : 0) };
  const none: ArenaAward = { topia: 0, gear: null, firstWin: false, capped: false };
  if (!m || outcome !== "win") return { state: { ...t, arena: tally }, award: none };
  if (!t.owned.includes(m.gear.id)) {
    const paid = grant(t, { topia: ARENA.firstWin, chest: null, lines: [{ label: `Beat ${m.gear.name.split("'")[0]}`, topia: ARENA.firstWin }] }, `arena-first-${world}`, now);
    return {
      state: { ...paid, owned: [...paid.owned, m.gear.id], arena: { ...tally, gear: tally.gear ?? m.gear.id } },
      award: { topia: ARENA.firstWin, gear: m.gear, firstWin: true, capped: false },
    };
  }
  const n = a.paid?.day === today ? a.paid.n : 0;
  if (n >= ARENA.rematchPaidPerDay) return { state: { ...t, arena: tally }, award: { ...none, capped: true } };
  const paid = grant(t, { topia: ARENA.rematchWin, chest: null, lines: [{ label: "Arena rematch win", topia: ARENA.rematchWin }] }, `arena-${world}-${now.getTime()}`, now);
  return { state: { ...paid, arena: { ...tally, paid: { day: today, n: n + 1 } } }, award: { topia: ARENA.rematchWin, gear: null, firstWin: false, capped: false } };
}

/** Equips owned gear (or none). */
export function equipGear(t0: TopiaState, gearId: string | null): TopiaState {
  const t = readTopia(t0);
  const a = readArena(t);
  if (gearId && !t.owned.includes(gearId)) return t;
  const { gear: _drop, ...rest } = a;
  void _drop;
  return { ...t, arena: gearId ? { ...rest, gear: gearId } : rest };
}

/** The equipped gear's boost to mission $TOPIA, as a percentage (0 with none). */
export function gearBoostPct(t: TopiaState): number {
  const id = readArena(readTopia(t)).gear;
  return id && t.owned.includes(id) ? (gearById(id)?.boostPct ?? 0) : 0;
}
