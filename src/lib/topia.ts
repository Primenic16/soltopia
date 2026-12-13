// $TOPIA, the island's money (owner, 2026-12-11: "Earn it by playing"). In-game only: no real money,
// never bought, never described as worth money (master brief, section 4). Players earn $TOPIA coins
// and chests by playing, open the chests, and spend $TOPIA in the island store.
// Amounts are a first proposal; the owner can change them here.

import type { ArenaState } from "./arena.ts";

export type ChestSize = "small" | "medium" | "large";

export const CHESTS: Record<ChestSize, { name: string; topia: number; closed: string; open: string }> = {
  small: { name: "Palm basket", topia: 25, closed: "/art/flat/shop/chest_small_closed.webp", open: "/art/flat/shop/chest_small_open.webp" },
  medium: { name: "Driftwood chest", topia: 60, closed: "/art/flat/shop/chest_medium_closed.webp", open: "/art/flat/shop/chest_medium_open.webp" },
  large: { name: "Coral chest", topia: 150, closed: "/art/flat/shop/chest_large_closed.webp", open: "/art/flat/shop/chest_large_open.webp" },
};

/**
 * How you earn $TOPIA: every amount lives here, so it's easy to tune (owner, 2026-12-11: "Mix of all").
 * In-game points only: no real value, can't be bought or sold.
 * Rough maths for World 1 (10 missions, ~80 first-try right answers, its challenge):
 * 80 × 1 + 10 × 10 + 100 for restoring the world ≈ 280, plus Rival and streak extras.
 * Each first clear pays once, so replays can't be farmed.
 */
export const EARN = {
  /** Each question right on the first try, the first time you clear a mission. */
  perRightAnswer: 1,
  /** Finishing a story mission for the first time. */
  missionFirstClear: 10,
  /** All of a mission's real-market questions right (once per mission). */
  conquer: 5,
  /** Restoring a world: passing its CoinGecko Challenge for the first time. */
  worldRestored: 100,
  /** Each right answer in the Daily Quest (once a day). */
  questPerRight: 1,
  /** Playing the Daily Rival (once a day). */
  rivalPlayed: 5,
  /** Extra for beating the Rival. */
  rivalWin: 15,
  /** Streak extra, paid on your first finished run of a day: per streak day, up to the cap. */
  streakPerDay: 2,
  streakMax: 20,
  /** Sharing the game on X, once a day (owner 2026-12-13). Honour-based: we can't confirm the post. */
  shareX: 50,
  /** A friend joined through your share link and cleared a first mission (server-checked, Supabase; max 5 a day). */
  referral: 200,
  /**
   * Better answers, bigger cut (owner, 2026-12-11: "bad answer = decreases their cut").
   * The mission, world and Rival payouts are multiplied by your accuracy (right ÷ asked), so
   * all right pays 100% and each wrong answer shrinks the cut. Never takes away $TOPIA you already have.
   * Set to false to pay full amounts again.
   */
  scaleByAccuracy: true,
} as const;

/** Share of a payout you keep for `correct` right out of `total` (1 when scaling is off or nothing was asked). */
export function cutOf(correct: number, total: number): number {
  if (!EARN.scaleByAccuracy || total <= 0) return 1;
  return Math.max(0, Math.min(1, correct / total));
}

/** A payout scaled by the cut, rounded to whole $TOPIA. */
export const scaled = (base: number, cut: number) => Math.round(base * cut);

export const EARN_RULES: { what: string; get: string }[] = [
  { what: "Each right answer, first try", get: `+${EARN.perRightAnswer} $TOPIA` },
  { what: "Finish a mission for the first time", get: `+${EARN.missionFirstClear} $TOPIA` },
  { what: "All its real market questions right", get: `+${EARN.conquer} $TOPIA` },
  { what: "Restore a world (pass its CoinGecko Challenge)", get: `+${EARN.worldRestored} $TOPIA and a Coral chest` },
  { what: "Daily Quest: each right answer", get: `+${EARN.questPerRight}, and a Palm basket` },
  { what: "Play the Daily Rival", get: `+${EARN.rivalPlayed} $TOPIA` },
  { what: "Beat the Daily Rival", get: `+${EARN.rivalWin} $TOPIA and a Driftwood chest` },
  { what: "Keep your streak", get: `+${EARN.streakPerDay} a day, up to ${EARN.streakMax}` },
  { what: "Share Soltopia on X (once a day)", get: `+${EARN.shareX} $TOPIA` },
  { what: "A friend joins through your link and clears a mission", get: `+${EARN.referral} $TOPIA` },
];

/** Shown under the rules: how accuracy sets your cut. */
export const CUT_RULE = "Bonuses scale with your answers: all right keeps 100% of your cut, each wrong answer shrinks it. You never lose $TOPIA you already have.";

export type Chest = { id: string; size: ChestSize; from: string; at: string; openedAt?: string };
export type TopiaState = { balance: number; earned: number; chests: Chest[]; owned: string[]; /** Streak freezes bought and not used yet. */ freezes: number; /** Last day the streak extra was paid. */ streakDay?: string; /** Last day the X share reward was paid. */ shareDay?: string; /** Arena record and equipped gear (lib/arena.ts). */ arena?: ArenaState };

export const emptyTopia = (): TopiaState => ({ balance: 0, earned: 0, chests: [], owned: [], freezes: 0 });

/**
 * Something to spend $TOPIA on from the first mission (critique 2026-12-12, #7: "$TOPIA buys nothing").
 * A streak freeze keeps your streak alive over one missed day. Clothes join the store once drawn.
 */
export const STREAK_FREEZE = { price: 20, max: 2 } as const;

/** The X share reward: paid once per local day; later shares that day pay nothing. */
export function shareReward(t: TopiaState, today: string, now: Date): { state: TopiaState; topia: number } {
  if (t.shareDay === today) return { state: t, topia: 0 };
  const paid = grant(t, { topia: EARN.shareX, chest: null, lines: [{ label: "Shared on X", topia: EARN.shareX }] }, `share-x-${today}`, now);
  return { state: { ...paid, shareDay: today }, topia: EARN.shareX };
}

/** Referral rewards the server confirmed: EARN.referral per friend. `source` must be unique per claim. */
export function referralReward(t: TopiaState, friends: number, source: string, now: Date): TopiaState {
  if (friends <= 0) return t;
  const topia = friends * EARN.referral;
  return grant(t, { topia, chest: null, lines: [{ label: friends === 1 ? "A friend joined" : `${friends} friends joined`, topia }] }, source, now);
}

/** Buys one streak freeze. Fails (no change) without enough $TOPIA or when already holding the max. */
export function buyFreeze(t: TopiaState): { state: TopiaState; ok: boolean } {
  if (t.balance < STREAK_FREEZE.price || t.freezes >= STREAK_FREEZE.max) return { state: t, ok: false };
  return { state: { ...t, balance: t.balance - STREAK_FREEZE.price, freezes: t.freezes + 1 }, ok: true };
}

export function readTopia(raw: unknown): TopiaState {
  const r = (raw ?? {}) as Partial<TopiaState>;
  return {
    balance: typeof r.balance === "number" && r.balance >= 0 ? r.balance : 0,
    earned: typeof r.earned === "number" ? r.earned : 0,
    chests: Array.isArray(r.chests) ? r.chests.filter((c) => c && typeof c.id === "string" && c.size in CHESTS) : [],
    owned: Array.isArray(r.owned) ? r.owned.filter((x) => typeof x === "string") : [],
    freezes: typeof r.freezes === "number" && r.freezes > 0 ? Math.min(STREAK_FREEZE.max, Math.floor(r.freezes)) : 0,
    ...(typeof r.streakDay === "string" ? { streakDay: r.streakDay } : {}),
    ...(typeof r.shareDay === "string" ? { shareDay: r.shareDay } : {}),
    ...(r.arena && typeof r.arena === "object" && typeof r.arena.wins === "number" ? { arena: r.arena } : {}),
  };
}

export type TopiaGain = { topia: number; chest: ChestSize | null; /** Why each amount was paid, for results screens. */ lines?: { label: string; topia: number }[]; /** How many were right, and the share of the bonuses kept. */ cut?: { correct: number; total: number; pct: number } };

/** Adds coins and/or a chest. A chest id is unique per source, so one source never pays twice. */
export function grant(t: TopiaState, gain: TopiaGain, source: string, now: Date): TopiaState {
  const chests = gain.chest && !t.chests.some((c) => c.id === source) ? [...t.chests, { id: source, size: gain.chest, from: source, at: now.toISOString() }] : t.chests;
  return { ...t, balance: t.balance + gain.topia, earned: t.earned + gain.topia, chests };
}

/** Builds a gain from labelled amounts (zero lines dropped). */
export function gainOf(lines: { label: string; topia: number }[], chest: ChestSize | null = null, cut?: { correct: number; total: number }): TopiaGain {
  const kept = lines.filter((l) => l.topia > 0);
  return {
    topia: kept.reduce((a, l) => a + l.topia, 0),
    chest,
    lines: kept,
    ...(cut && cut.total > 0 && EARN.scaleByAccuracy ? { cut: { ...cut, pct: Math.round(cutOf(cut.correct, cut.total) * 100) } } : {}),
  };
}

/** The streak extra, once a day, from a 2-day streak up. Returns the line to add (or null) and the marked state. */
export function streakExtra(t: TopiaState, today: string, streak: number): { line: { label: string; topia: number } | null; state: TopiaState } {
  if (t.streakDay === today || streak < 2) return { line: null, state: t };
  return { line: { label: `${streak}-day streak`, topia: Math.min(EARN.streakMax, streak * EARN.streakPerDay) }, state: { ...t, streakDay: today } };
}

/** Opens an earned chest: its $TOPIA goes to the balance. Opening twice does nothing. */
export function openChest(t: TopiaState, id: string, now: Date): { state: TopiaState; topia: number } {
  const c = t.chests.find((x) => x.id === id);
  if (!c || c.openedAt) return { state: t, topia: 0 };
  const topia = CHESTS[c.size].topia;
  return {
    state: { ...t, balance: t.balance + topia, earned: t.earned + topia, chests: t.chests.map((x) => (x.id === id ? { ...x, openedAt: now.toISOString() } : x)) },
    topia,
  };
}

/** Buys a store item with $TOPIA. Fails (no change) without enough $TOPIA or if already owned. */
export function buy(t: TopiaState, itemId: string, price: number): { state: TopiaState; ok: boolean } {
  if (t.owned.includes(itemId) || price < 0 || t.balance < price) return { state: t, ok: false };
  return { state: { ...t, balance: t.balance - price, owned: [...t.owned, itemId] }, ok: true };
}

export const unopened = (t: TopiaState) => t.chests.filter((c) => !c.openedAt);
