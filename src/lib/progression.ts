// Pure progression rules: XP and streaks. Unlocks: src/lib/campaign/unlocks.ts.
// Rewards go through a ledger keyed by mission, so replaying a mission can
// never pay its first-completion reward twice. Storage lives in progressionStore.ts.

import { migrateLegacyClothes, OUTFITS_READY, refundRetiredClothes } from "../content/outfits.ts";
import { CAST_READY } from "../content/players.ts";
import type { PlayerLook } from "../content/playerLook.ts";
import { gearBoostPct } from "./arena.ts";
import { cutOf, gainOf, grant, scaled, readTopia, streakExtra, EARN, type TopiaGain, type TopiaState } from "./topia.ts";

export const PROGRESSION_VERSION = 3;

export type MissionRecord = {
  /** Best stars ever reached (1..3) */
  stars: 1 | 2 | 3;
  /** Real-data challenge passed at least once */
  conquered: boolean;
  completions: number;
  firstCompletedAt: string;
  lastCompletedAt: string;
};

export type Ledger = {
  /** Mission ids whose first-completion reward was paid */
  firstClear: string[];
  /** Highest star count paid for, per mission */
  starsPaid: Record<string, number>;
  /** Mission ids whose conquer bonus was paid */
  conquerPaid: string[];
};

export type DailyGoal = "casual" | "regular" | "serious";
export const DAILY_GOAL_XP: Record<DailyGoal, number> = { casual: 20, regular: 50, serious: 100 };

export type Profile = {
  name: string | null;
  goal: string | null;
  level: string | null;
  roast: RoastLevel;
  /** Said they are 18 or older at onboarding. Savage roasts need this; null = not asked yet. */
  adult: boolean | null;
  dailyGoal: DailyGoal;
  /** The UI look the player picked (owner, 2026-12-10: both kept as a setting). */
  onboarded: boolean;
  createdAt: string | null;
  /** Asked before the game starts (owner, 2026-12-10): male, female or other. null = not asked yet.
   * Decides the rival: female → Dario, male or other → Nathalie (see rivalFor in content/rivalFlirt.ts). */
  gender: "male" | "female" | "other" | null;
  /** Rival override from settings. null = follow gender. A rival only flirts with the gender the owner set
   * for them; with the other rival the player still gets teasing and grudging respect, never flirting. */
  rival: "nathalie" | "dario" | null;
  /** When the end-of-game door opened and the secret tip card was revealed. null = not yet. */
  secretTipAt: string | null;
  /** The player's look from the character creator (src/content/playerLook.ts). Missing = default for their gender. */
  look?: PlayerLook;
};

/** One day's Daily Rival result. Only the first finished run of a day counts. */
export type RivalRecord = { score: number; total: number; rivalScore: number; outcome: "win" | "loss" | "draw"; at: string };

/** A wallet-signed on-chain record of an achievement (Solana devnet memo). */
export type ChainProof = { wallet: string; signature: string; cluster: "devnet"; memo: string; verifiedAt: string | null };

export type ProgressionState = {
  version: number;
  xp: number;
  streak: number;
  /** Local date YYYY-MM-DD of the last activity (mission or rival) */
  lastDay: string | null;
  /** XP earned on `today.day`, for the daily goal */
  today: { day: string | null; xp: number };
  missions: Record<string, MissionRecord>;
  /** $TOPIA balance, earned chests and store items (optional: older saves have none). */
  topia?: TopiaState;
  /** Daily Quest results by local day (optional: older saves have none). */
  quests?: Record<string, QuestRecord>;
  ledger: Ledger;
  /** Daily Rival results by rival day (UTC date YYYY-MM-DD: the same puzzle for everyone) */
  rival: Record<string, RivalRecord>;
  /** Optional Solana wallet the player connected (public address only) */
  wallet: { address: string; name: string } | null;
  /** On-chain proofs by achievement id. Earning itself is derived (see achievements.ts). */
  proofs: Record<string, ChainProof>;
  /** Skip-test (placement) results by world id: the latest attempt; a pass is final. */
  placement: Record<string, PlacementRecord>;
  /** Missions finished per local day (YYYY-MM-DD → count), replays included. Feeds "Your week". */
  missionDays: Record<string, number>;
  /** Onboarding answers and settings */
  profile: Profile;
};

/** A world's skip test: its mastery challenge played with no retries. */
export type PlacementRecord = { day: string; passed: boolean; correct: number; total: number; at: string };
/** Share of questions that must be right on the first try to skip a world. */
export const PLACEMENT_PASS = 0.8;

export type RoastLevel = "gentle" | "cheeky" | "savage";

/** Two looks of the same UI: "minimal" (flat, the default) and "comic" (ink outlines, sticker style). */

/** The roast level Sollie actually uses: savage only for players who said they are 18+. */
export function effectiveRoast(profile: { roast: RoastLevel; adult: boolean | null }): RoastLevel {
  return profile.roast === "savage" && profile.adult !== true ? "cheeky" : profile.roast;
}

export const REWARDS = {
  firstClearXp: 50,
  perStarXp: 10,
  conquerXp: 20,
  replayXp: 5,
  rivalPlayXp: 15,
  rivalWinXp: 25,
  questPerRightXp: 3,
  questDoneXp: 10,
} as const;

export function emptyProgression(): ProgressionState {
  return {
    version: PROGRESSION_VERSION,
    xp: 0,
    streak: 0,
    lastDay: null,
    today: { day: null, xp: 0 },
    missions: {},
    ledger: { firstClear: [], starsPaid: {}, conquerPaid: [] },
    rival: {},
    wallet: null,
    proofs: {},
    placement: {},
    missionDays: {},
    profile: { name: null, goal: null, level: null, roast: "cheeky", adult: null, dailyGoal: "regular", onboarded: false, createdAt: null, gender: null, rival: null, secretTipAt: null },
  };
}

export type MissionResult = { missionId: string; /** The mission's world (Arena gear boosts its own world). */ world?: string; stars: 1 | 2 | 3; conquered: boolean; /** A CoinGecko Challenge (world mastery): pays a Coral chest on first clear. */ mastery?: boolean; /** Questions right on the first try (pays $TOPIA on first clear). */ correct?: number; /** Questions asked (sets the accuracy cut). */ total?: number };

export type Award = {
  xp: number;
  firstClear: boolean;
  newBestStars: boolean;
  conquerBonus: boolean;
  streakAfter: number;
  /** Why each XP line was paid, for the results screen */
  lines: { label: string; xp: number }[];
  /** $TOPIA coins and chest earned by this run */
  topia: TopiaGain;
};

/** Previous calendar day of a YYYY-MM-DD date string. */
export function dayBefore(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return dt.toISOString().slice(0, 10);
}

/**
 * Apply a finished mission. Pure: returns the next state and what was awarded.
 * - First clear: base XP, once per mission, ever.
 * - Stars: XP only for stars above the best already paid.
 * - Conquer bonus: once per mission, the first time the real-data challenge is all correct.
 * - Replays: a small fixed XP so practice still counts, capped by the ledger rules above.
 * - Streak: +1 on the first mission of a new day, reset to 1 after a missed day.
 */
export function applyMissionResult(
  prev: ProgressionState,
  result: MissionResult,
  now: Date,
  today: string,
): { state: ProgressionState; award: Award } {
  const id = result.missionId;
  const ledger: Ledger = {
    firstClear: [...prev.ledger.firstClear],
    starsPaid: { ...prev.ledger.starsPaid },
    conquerPaid: [...prev.ledger.conquerPaid],
  };
  const lines: Award["lines"] = [];

  const firstClear = !ledger.firstClear.includes(id);
  if (firstClear) {
    ledger.firstClear.push(id);
    lines.push({ label: "Mission cleared", xp: REWARDS.firstClearXp });
  } else {
    lines.push({ label: "Practice run", xp: REWARDS.replayXp });
  }

  const paidStars = ledger.starsPaid[id] ?? 0;
  const newBestStars = result.stars > paidStars;
  if (newBestStars) {
    lines.push({ label: `${result.stars} star${result.stars > 1 ? "s" : ""}`, xp: (result.stars - paidStars) * REWARDS.perStarXp });
    ledger.starsPaid[id] = result.stars;
  }

  const conquerBonus = result.conquered && !ledger.conquerPaid.includes(id);
  if (conquerBonus) {
    ledger.conquerPaid.push(id);
    lines.push({ label: "Real market challenge", xp: REWARDS.conquerXp });
  }



  const old = prev.missions[id];
  const iso = now.toISOString();
  const record: MissionRecord = {
    stars: old ? (Math.max(old.stars, result.stars) as 1 | 2 | 3) : result.stars,
    conquered: (old?.conquered ?? false) || result.conquered,
    completions: (old?.completions ?? 0) + 1,
    firstCompletedAt: old?.firstCompletedAt ?? iso,
    lastCompletedAt: iso,
  };

  const xp = lines.reduce((a, l) => a + l.xp, 0);
  // The day's first mission, cleared or replayed, earns a Palm basket (owner 2026-12-14: back after the Daily Quest cut).
  const firstToday = !prev.missionDays[today];
  const missionDays = { ...prev.missionDays, [today]: (prev.missionDays[today] ?? 0) + 1 };
  const touched = touchDay(prev, today, xp);
  const streak = streakExtra(readTopia(touched.topia), today, touched.streak);
  const right = result.correct ?? 0;
  const asked = result.total ?? right;
  const cut = cutOf(right, asked);
  const topiaGain = gainOf(
    [
      { label: "Right answers", topia: firstClear ? right * EARN.perRightAnswer : 0 },
      { label: "Mission bonus", topia: firstClear && !result.mastery ? scaled(EARN.missionFirstClear, cut) : 0 },
      { label: "World restored", topia: firstClear && result.mastery ? scaled(EARN.worldRestored, cut) : 0 },
      { label: "Real market questions", topia: conquerBonus ? EARN.conquer : 0 },
      ...(firstClear ? gearLine(streak.state, result.world, right * EARN.perRightAnswer + (result.mastery ? scaled(EARN.worldRestored, cut) : scaled(EARN.missionFirstClear, cut))) : []),
      ...(streak.line ? [streak.line] : []),
    ],
    firstClear && result.mastery ? "large" : null,
    firstClear ? { correct: right, total: asked } : undefined,
  );
  const paid = grant(streak.state, topiaGain, `mission-${id}`, now);
  const topia = firstToday ? grant(paid, { topia: 0, chest: "small" }, `daily-first-${today}`, now) : paid;
  // Results show one chest: the bigger one if both came today.
  if (firstToday && !topiaGain.chest) topiaGain.chest = "small";
  const state: ProgressionState = { ...touched, missions: { ...prev.missions, [id]: record }, ledger, missionDays, topia };
  return { state, award: { xp, firstClear, newBestStars, conquerBonus, streakAfter: state.streak, lines, topia: topiaGain } };
}

/** Arena gear boost on a first clear: the equipped gear's % of the mission's $TOPIA (lib/arena.ts). */
function gearLine(t: TopiaState, world: string | undefined, base: number): { label: string; topia: number }[] {
  const pct = gearBoostPct(t, world);
  const topia = Math.round((base * pct) / 100);
  return pct && topia > 0 ? [{ label: `Gear boost (+${pct}%)`, topia }] : [];
}

/** Counts activity on `today`: adds XP, moves the streak (+1 on a new day, reset after a gap).
 *  A one-day gap is covered by a streak freeze bought in the shop, if the player has one (it's used up). */
export function touchDay(prev: ProgressionState, today: string, xp: number): ProgressionState {
  const t = readTopia(prev.topia);
  const bridged = prev.lastDay === dayBefore(dayBefore(today)) && t.freezes > 0;
  const streak = prev.lastDay === today ? prev.streak : prev.lastDay === dayBefore(today) || bridged ? prev.streak + 1 : 1;
  const todayXp = prev.today.day === today ? prev.today.xp + xp : xp;
  return { ...prev, xp: prev.xp + xp, streak, lastDay: today, today: { day: today, xp: todayXp }, ...(bridged ? { topia: { ...t, freezes: t.freezes - 1 } } : {}) };
}

/** XP earned today (0 if the stored day is not today). */
export const xpToday = (s: ProgressionState, today: string) => (s.today.day === today ? s.today.xp : 0);

export type RivalAward = { counted: boolean; outcome: RivalRecord["outcome"]; xp: number; lines: { label: string; xp: number }[]; topia?: TopiaGain };

/**
 * Records a Daily Rival run. The first finished run of a day is the official
 * result and pays XP once; later runs that day are practice (no XP, not recorded).
 */
export function applyRivalResult(prev: ProgressionState, rivalDay: string, today: string, score: number, total: number, rivalScore: number, now: Date): { state: ProgressionState; award: RivalAward } {
  const outcome: RivalRecord["outcome"] = score > rivalScore ? "win" : score < rivalScore ? "loss" : "draw";
  if (prev.rival[rivalDay]) return { state: prev, award: { counted: false, outcome, xp: 0, lines: [], topia: { topia: 0, chest: null } } };
  const lines: { label: string; xp: number }[] = [{ label: "Daily Rival played", xp: REWARDS.rivalPlayXp }];
  if (outcome === "win") lines.push({ label: "Beat the rival", xp: REWARDS.rivalWinXp });
  const xp = lines.reduce((a, l) => a + l.xp, 0);
  const state = touchDay(prev, today, xp);
  const streak = streakExtra(readTopia(state.topia), today, state.streak);
  const gain = gainOf(
    [
      { label: "Daily Rival played", topia: scaled(EARN.rivalPlayed, cutOf(score, total)) },
      { label: "You beat the Rival", topia: outcome === "win" ? scaled(EARN.rivalWin, cutOf(score, total)) : 0 },
      ...(streak.line ? [streak.line] : []),
    ],
    outcome === "win" ? "medium" : null,
    { correct: score, total },
  );
  return {
    state: { ...state, rival: { ...prev.rival, [rivalDay]: { score, total, rivalScore, outcome, at: now.toISOString() } }, topia: grant(streak.state, gain, `rival-${rivalDay}`, now) },
    award: { counted: true, outcome, xp, lines, topia: gain },
  };
}

export type QuestRecord = { correct: number; total: number; at: string };

/** Records the Daily Quest. The first finished run of a day pays XP once; replays are practice. */
export function applyQuestResult(prev: ProgressionState, today: string, correct: number, total: number, now: Date): { state: ProgressionState; award: { counted: boolean; xp: number; lines: { label: string; xp: number }[]; topia: TopiaGain } } {
  if (prev.quests?.[today]) return { state: prev, award: { counted: false, xp: 0, lines: [], topia: { topia: 0, chest: null } } };
  const lines = [
    { label: "Daily Quest done", xp: REWARDS.questDoneXp },
    { label: `${correct} right answer${correct === 1 ? "" : "s"}`, xp: correct * REWARDS.questPerRightXp },
  ];
  const xp = lines.reduce((a, l) => a + l.xp, 0);
  const state = touchDay(prev, today, xp);
  const streak = streakExtra(readTopia(state.topia), today, state.streak);
  const gain = gainOf([{ label: "Quest answers", topia: correct * EARN.questPerRight }, ...(streak.line ? [streak.line] : [])], "small", { correct, total });
  return { state: { ...state, quests: { ...(prev.quests ?? {}), [today]: { correct, total, at: now.toISOString() } }, topia: grant(streak.state, gain, `quest-${today}`, now) }, award: { counted: true, xp, lines, topia: gain } };
}

export function rivalTally(s: ProgressionState) {
  const r = Object.values(s.rival);
  return { played: r.length, wins: r.filter((x) => x.outcome === "win").length, losses: r.filter((x) => x.outcome === "loss").length, draws: r.filter((x) => x.outcome === "draw").length };
}

/** Streak shown today: 0 if the last mission was before yesterday. */
export function liveStreak(state: ProgressionState, today: string): number {
  if (!state.lastDay) return 0;
  if (state.lastDay === today || state.lastDay === dayBefore(today)) return state.streak;
  // A streak freeze holds the streak over one missed day.
  return state.lastDay === dayBefore(dayBefore(today)) && readTopia(state.topia).freezes > 0 ? state.streak : 0;
}

/**
 * Repairs or upgrades whatever was in storage. Older versions are upgraded
 * (never wiped); unknown junk becomes a fresh state.
 */
export function migrate(raw: unknown): ProgressionState {
  const state = migrateFields(raw);
  // Character select replaced the creator (2026-12-13): clothes bought with $TOPIA are refunded.
  // The look stays: charOf() maps it to the starter of the same base (Alex or Rachel).
  if (CAST_READY) {
    const t = readTopia(state.topia);
    const r = refundRetiredClothes(t);
    return r.refunded || r.topia !== t ? { ...state, topia: r.topia } : state;
  }
  // Clothes shop (2026-12-12): old island_shirt / surf_set become their closest new items, or a refund.
  if (!OUTFITS_READY) return state;
  const t = readTopia(state.topia);
  const r = migrateLegacyClothes(t, state.profile.look);
  if (r.topia === t && r.look === state.profile.look) return state;
  return { ...state, topia: r.topia, profile: { ...state.profile, look: r.look } };
}

function migrateFields(raw: unknown): ProgressionState {
  const base = emptyProgression();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<ProgressionState>;
  if (typeof r.version !== "number" || r.version < 2 || r.version > PROGRESSION_VERSION) return base;
  // v2 → v3: new fields get defaults; XP, missions, ledger and profile carry over.
  return {
    ...base,
    xp: typeof r.xp === "number" ? r.xp : 0,
    streak: typeof r.streak === "number" ? r.streak : 0,
    lastDay: typeof r.lastDay === "string" ? r.lastDay : null,
    today: r.today && typeof r.today.xp === "number" ? r.today : base.today,
    missions: r.missions ?? {},
    // The Lost Atlas was dropped (owner, 2026-12-12): old saves may still carry ledger.fragments; it's ignored.
    ledger: (({ fragments: _dropped, ...l }: Partial<Ledger> & { fragments?: unknown }) => ({ ...base.ledger, ...l }))(r.ledger ?? {}),
    rival: r.rival ?? {},
    ...(r.quests && typeof r.quests === "object" ? { quests: r.quests } : {}),
    ...(r.topia ? { topia: readTopia(r.topia) } : {}),
    wallet: r.wallet ?? null,
    proofs: r.proofs ?? {},
    placement: r.placement ?? {},
    missionDays: r.missionDays && typeof r.missionDays === "object" ? r.missionDays : backfillMissionDays(r.missions ?? {}),
    // Comic was dropped (2026-12-10): an old saved "theme" is ignored and not kept.
    profile: (({ theme: _dropped, ...rest }) => ({ ...base.profile, ...rest }))((r.profile ?? {}) as Partial<Profile> & { theme?: unknown }),
    version: PROGRESSION_VERSION,
  };
}

/** Local calendar day (YYYY-MM-DD) of an ISO timestamp. */
export const localDayOf = (iso: string) => new Date(iso).toLocaleDateString("en-CA");

/**
 * Saves from before the per-day log: rebuild what the records still prove, one finish at the
 * first clear and one at the latest run. Runs in between left no trace, so they are not guessed.
 */
export function backfillMissionDays(missions: Record<string, MissionRecord>): Record<string, number> {
  const days: Record<string, number> = {};
  const add = (iso: string | undefined) => {
    if (!iso || Number.isNaN(Date.parse(iso))) return;
    const d = localDayOf(iso);
    days[d] = (days[d] ?? 0) + 1;
  };
  for (const m of Object.values(missions)) {
    add(m.firstCompletedAt);
    if (m.completions > 1 && m.lastCompletedAt !== m.firstCompletedAt) add(m.lastCompletedAt);
  }
  return days;
}

/** Monday-to-Sunday week holding `today`, with the missions finished each day. */
export function missionWeek(state: ProgressionState, today: string): { day: string; count: number; isToday: boolean; isFuture: boolean }[] {
  const [y, m, d] = today.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  const monday = new Date(t);
  monday.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(monday);
    dt.setUTCDate(monday.getUTCDate() + i);
    const day = dt.toISOString().slice(0, 10);
    return { day, count: state.missionDays[day] ?? 0, isToday: day === today, isFuture: day > today };
  });
}

// ---------- skip tests (placement) ----------

export type PlacementScore = { correct: number; total: number; conquered: boolean; stars: 1 | 2 | 3 };

export const placementPassed = (s: PlacementScore) => s.total > 0 && s.correct / s.total >= PLACEMENT_PASS && s.conquered;

/** A world's skip test can be taken if it hasn't been passed and wasn't already failed today. */
export function canTakePlacement(p: ProgressionState, worldId: string, today: string): boolean {
  const r = p.placement[worldId];
  return !r || (!r.passed && r.day !== today);
}

/**
 * Records a skip-test attempt. A pass also clears the world's mastery challenge
 * (paying its rewards once, like a normal clear), which completes the world and
 * opens the next one. A fail changes nothing else.
 */
export function applyPlacement(
  prev: ProgressionState,
  worldId: string,
  masteryId: string,
  score: PlacementScore,
  today: string,
  now: Date,
): { state: ProgressionState; passed: boolean; award: Award | null } {
  if (!canTakePlacement(prev, worldId, today)) return { state: prev, passed: Boolean(prev.placement[worldId]?.passed), award: null };
  const passed = placementPassed(score);
  const record: PlacementRecord = { day: today, passed, correct: score.correct, total: score.total, at: now.toISOString() };
  let state: ProgressionState = { ...prev, placement: { ...prev.placement, [worldId]: record } };
  let award: Award | null = null;
  if (passed) {
    const r = applyMissionResult(state, { missionId: masteryId, stars: score.stars, conquered: score.conquered }, now, today);
    state = { ...r.state, placement: state.placement };
    award = r.award;
  }
  return { state, passed, award };
}
