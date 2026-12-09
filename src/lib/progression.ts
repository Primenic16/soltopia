// Pure progression rules: XP, streaks, Atlas fragments. Unlocks: src/lib/campaign/unlocks.ts.
// Rewards go through a ledger keyed by mission, so replaying a mission can
// never pay its first-completion reward twice. Storage lives in progressionStore.ts.

export const PROGRESSION_VERSION = 2;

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
  /** Mission ids whose Atlas fragment was granted */
  fragments: string[];
  /** Mission ids whose conquer bonus was paid */
  conquerPaid: string[];
};

export type ProgressionState = {
  version: number;
  xp: number;
  streak: number;
  /** Local date YYYY-MM-DD of the last completed mission */
  lastDay: string | null;
  missions: Record<string, MissionRecord>;
  ledger: Ledger;
  /** Onboarding answers and settings */
  profile: { name: string | null; goal: string | null; level: string | null; roast: RoastLevel; onboarded: boolean };
};

export type RoastLevel = "gentle" | "cheeky" | "savage";

export const REWARDS = {
  firstClearXp: 50,
  perStarXp: 10,
  conquerXp: 20,
  replayXp: 5,
} as const;

export function emptyProgression(): ProgressionState {
  return {
    version: PROGRESSION_VERSION,
    xp: 0,
    streak: 0,
    lastDay: null,
    missions: {},
    ledger: { firstClear: [], starsPaid: {}, fragments: [], conquerPaid: [] },
    profile: { name: null, goal: null, level: null, roast: "cheeky", onboarded: false },
  };
}

export type MissionResult = { missionId: string; stars: 1 | 2 | 3; conquered: boolean };

export type Award = {
  xp: number;
  fragment: boolean;
  firstClear: boolean;
  newBestStars: boolean;
  conquerBonus: boolean;
  streakAfter: number;
  /** Why each XP line was paid, for the results screen */
  lines: { label: string; xp: number }[];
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
 * - First clear: base XP + one Atlas fragment, once per mission, ever.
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
    fragments: [...prev.ledger.fragments],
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

  const fragment = !ledger.fragments.includes(id);
  if (fragment) ledger.fragments.push(id);

  let streak = prev.streak;
  if (prev.lastDay !== today) streak = prev.lastDay === dayBefore(today) ? prev.streak + 1 : 1;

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
  const state: ProgressionState = {
    ...prev,
    xp: prev.xp + xp,
    streak,
    lastDay: today,
    missions: { ...prev.missions, [id]: record },
    ledger,
  };
  return { state, award: { xp, fragment, firstClear, newBestStars, conquerBonus, streakAfter: streak, lines } };
}

/** Streak shown today: 0 if the last mission was before yesterday. */
export function liveStreak(state: ProgressionState, today: string): number {
  if (!state.lastDay) return 0;
  return state.lastDay === today || state.lastDay === dayBefore(today) ? state.streak : 0;
}

/** Repairs or upgrades whatever was in storage. Unknown junk becomes a fresh state. */
export function migrate(raw: unknown): ProgressionState {
  const base = emptyProgression();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<ProgressionState>;
  if (r.version !== PROGRESSION_VERSION) return base;
  return {
    ...base,
    ...r,
    ledger: { ...base.ledger, ...(r.ledger ?? {}) },
    profile: { ...base.profile, ...(r.profile ?? {}) },
    missions: r.missions ?? {},
  };
}
