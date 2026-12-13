// Battle moves (owner 2026-12-13: "yeah do this. just like in pokemon. there needs to be one character with heal
// too"). Every superpower has a real effect in the Arena, used once a match with the Power button; an islander bot
// uses the same move when it fires its power. The live CoinGecko card still shows alongside, as before.
// Owner rule for the wording: "easy shit". Effect lines are 2-4 plain words with a number. No jargon.
// Pure functions only: the fight screen (components/play/ArenaScreen.tsx) holds the state.
import { ARENA, points } from "./arena.ts";
import type { ChoiceStep } from "./lesson/types.ts";

/** Sets the effect animation: green sparkles (heal), blue bubble (shield), red flash (boost), gold (time), purple (trick). */
export type MoveKind = "heal" | "shield" | "boost" | "time" | "trick";

export type Move = {
  /** Plain effect line, shown on the Power button, the sheet ("In battle:") and the badge. */
  short: string;
  kind: MoveKind;
  /** Jaylen is THE healer: tagged on his card and sheet. */
  healer?: true;
  /** One plain line on top of the live CoinGecko card. */
  card: string;
  // Instant heals, never above max HP.
  healMaxPct?: number;
  healLostPct?: number;
  // How long a lasting effect holds. Counts from the question it's used on.
  turns?: number;
  untilRight?: true;
  untilHit?: true;
  misses?: number;
  /** Your hits ×dmg while active (only within `fastMs` if set, only on chart questions if `chartOnly`). */
  dmg?: number;
  chartOnly?: true;
  fastMs?: number;
  /** Damage you take when YOU answer wrong, ×this. */
  wrongTaken?: number;
  /** Damage you take from the next hit, ×this (0 = blocked). */
  hitTaken?: number;
  /** Seconds added to your clock, or taken off the opponent's. */
  sec?: number;
  foeSec?: number;
  /** HP back on a right answer. */
  healOnRight?: number;
  removeWrong?: true;
  clue?: true;
  /** When the move can be used at all. */
  needs?: "behind" | "belowHalf" | "hurt";
};

/** By character id. The numbers are the lead's draft (2026-12-13), Jaylen raised to 30% of max HP as THE healer. */
export const MOVES: Record<string, Move> = {
  // Tier 3
  amara: { short: "+5 sec · Misses hurt half", kind: "time", turns: 1, sec: 5, wrongTaken: 0.5, card: "Is today's move normal?" },
  jun: { short: "Next 2 hits x1.25", kind: "boost", turns: 2, dmg: 1.25, card: "The last few candles" },
  valentina: { short: "Answer in 3 sec: x2", kind: "boost", turns: 1, dmg: 2, fastMs: 3000, card: "New Solana pools" },
  sofia: { short: "Right x2 · Wrong hurts x1.5", kind: "boost", turns: 1, dmg: 2, wrongTaken: 1.5, card: "How wild is the swing?" },
  rico: { short: "When behind: next hit x1.75", kind: "boost", untilRight: true, dmg: 1.75, needs: "behind", card: "Biggest exchanges today" },
  jaylen: { short: "Heal 30%", kind: "heal", healer: true, healMaxPct: 0.3, needs: "hurt", card: "How much traded today" },
  tane: { short: "Block next hit", kind: "shield", untilHit: true, hitTaken: 0, card: "Copycat coins" },
  // Earned (after the Masked Council). Dario: the chart show-off. Nathalie: studies, so she takes her time.
  dario: { short: "4 turns: chart hits x1.25", kind: "boost", turns: 4, dmg: 1.25, chartOnly: true, card: "The last few candles" },
  nathalie: { short: "+3 sec for 3 turns", kind: "time", turns: 3, sec: 3, card: "What the project is" },
  // Tier 2
  aiko: { short: "Next 2 misses hurt half", kind: "shield", misses: 2, wrongTaken: 0.5, card: "7-day high and low" },
  priya: { short: "Get a clue", kind: "trick", turns: 1, clue: true, card: "What the project is" },
  noah: { short: "Enemy's next hit -50%", kind: "shield", untilHit: true, hitTaken: 0.5, card: "The whole market's mood" },
  mei: { short: "+5 sec for 2 turns", kind: "time", turns: 2, sec: 5, card: "Top movers today" },
  kofi: { short: "Heal 25% of lost HP", kind: "heal", healLostPct: 0.25, needs: "hurt", card: "The one-year picture" },
  // Tier 1
  finn: { short: "Remove 1 wrong answer", kind: "trick", turns: 1, removeWrong: true, card: "The coin's profile" },
  mateo: { short: "Next hit x1.5", kind: "boost", untilRight: true, dmg: 1.5, card: "Most searched coins" },
  leila: { short: "Under half HP: x1.5 + heal 200", kind: "heal", untilRight: true, dmg: 1.5, healOnRight: 200, needs: "belowHalf", card: "Biggest dips today" },
  diego: { short: "Enemy -3 sec", kind: "trick", turns: 1, foeSec: 3, card: "Meme coins today" },
  hana: { short: "3 turns: +3 sec, hits x1.1", kind: "time", turns: 3, sec: 3, dmg: 1.1, card: "Price, 24h and 7 days" },
};

export const moveOf = (charId: string | undefined | null): Move | undefined => (charId ? MOVES[charId] : undefined);

/** Coin strength × a move's boost, never above this. */
export const DMG_CAP = 2.5;

/** A move that's still working on one side. */
export type Active = { move: Move; turnsLeft: number; missesLeft: number };
export const activate = (move: Move): Active | null =>
  move.turns || move.untilRight || move.untilHit || move.misses ? { move, turnsLeft: move.turns ?? Infinity, missesLeft: move.misses ?? Infinity } : null;

export type SideNow = { hp: number; max: number };

/** Why the move can't be used right now ("" = it can). Short, for the button. */
export function blockedReason(move: Move, me: SideNow, foe: SideNow, q: ChoiceStep): string {
  if (move.needs === "hurt" && me.hp >= me.max) return "HP is full";
  if (move.needs === "behind" && me.hp / me.max >= foe.hp / foe.max) return "Only when behind";
  if (move.needs === "belowHalf" && me.hp > me.max / 2) return "Only under half HP";
  if (move.removeWrong && q.choices.length < 3) return "Needs 3+ answers";
  if (move.clue && !clueFor(q)) return "No clue here";
  return "";
}

/** HP an instant heal gives back, never above max. */
export function instantHeal(move: Move, me: SideNow): number {
  const lost = me.max - me.hp;
  const raw = move.healMaxPct ? me.max * move.healMaxPct : move.healLostPct ? lost * move.healLostPct : 0;
  return Math.max(0, Math.min(lost, Math.round(raw)));
}

/** Seconds on a side's clock this question. */
export const clockMs = (mine: Active | null, theirs: Active | null) =>
  (ARENA.secondsPerQuestion + (mine?.move.sec ?? 0) - (theirs?.move.foeSec ?? 0)) * 1000;

export type Answer = { right: boolean; ms: number };
export type SideIn = { answer: Answer; limitMs: number; coin: number; active: Active | null; hp: number; max: number; /** The question shows a chart or data visual. */ chart?: boolean };
export type Resolved = {
  toThem: number;
  toYou: number;
  healMe: number;
  healFoe: number;
  meAfter: Active | null;
  foeAfter: Active | null;
  /** Short log lines: "Hit blocked!", "Power hit x1.5!". */
  notes: { who: "me" | "foe"; text: string }[];
};

/** Your hits' multiplier: coin strength × an active boost, capped at DMG_CAP. */
function hitMult(side: SideIn): number {
  const a = side.active;
  const boost = a?.move.dmg && side.answer.right && (!a.move.fastMs || side.answer.ms <= a.move.fastMs) && (!a.move.chartOnly || side.chart) ? a.move.dmg : 1;
  return Math.min(DMG_CAP, side.coin * boost);
}

/** Damage `side` takes: ×wrongTaken when it answered wrong, ×hitTaken for a shield. */
function takenMult(side: SideIn): number {
  const m = side.active?.move;
  if (!m) return 1;
  let k = 1;
  if (m.wrongTaken !== undefined && !side.answer.right) k *= m.wrongTaken;
  if (m.hitTaken !== undefined) k *= m.hitTaken;
  return k;
}

function after(side: SideIn, tookHit: boolean): Active | null {
  const a = side.active;
  if (!a) return null;
  const turnsLeft = a.turnsLeft - 1;
  const missesLeft = side.answer.right ? a.missesLeft : a.missesLeft - 1;
  if (turnsLeft <= 0 || missesLeft <= 0) return null;
  if (a.move.untilRight && side.answer.right) return null;
  if (a.move.untilHit && tookHit) return null;
  return { ...a, turnsLeft, missesLeft };
}

/**
 * One question, both answers in: the damage each way and what's left of each side's move. A right answer hits by
 * speed (lib/arena.ts points, on that side's own clock); you also take ARENA.missHit when you answer wrong.
 */
export function resolve(me: SideIn, foe: SideIn): Resolved {
  const notes: Resolved["notes"] = [];
  const myBase = points(me.answer.right, me.answer.ms, me.limitMs);
  const foeBase = points(foe.answer.right, foe.answer.ms, foe.limitMs);
  const youBase = me.answer.right ? foeBase : Math.max(foeBase, ARENA.missHit);

  const myBoost = hitMult(me);
  const foeBoost = hitMult(foe);
  if (myBase && me.active?.move.dmg && myBoost > me.coin) notes.push({ who: "me", text: `Power hit x${me.active.move.dmg}!` });
  if (foeBase && foe.active?.move.dmg && foeBoost > foe.coin) notes.push({ who: "foe", text: `Power hit x${foe.active.move.dmg}!` });

  const toThem = Math.round(myBase * myBoost * takenMult(foe));
  const toYou = Math.round(youBase * foeBoost * takenMult(me));
  const shieldNote = (side: SideIn, base: number, who: "me" | "foe") => {
    const m = side.active?.move;
    if (!base || !m) return;
    if (m.hitTaken === 0) notes.push({ who, text: "Hit blocked!" });
    else if (m.hitTaken !== undefined || (m.wrongTaken !== undefined && m.wrongTaken < 1 && !side.answer.right)) notes.push({ who, text: "Hit cut in half!" });
    else if (m.wrongTaken !== undefined && m.wrongTaken > 1 && !side.answer.right) notes.push({ who, text: `Ouch, x${m.wrongTaken}!` });
  };
  shieldNote(me, youBase, "me");
  shieldNote(foe, myBase, "foe");

  // Heal on a right answer (Leila), if still standing, never above max.
  const healOn = (side: SideIn, taken: number) => {
    const h = side.active?.move.healOnRight;
    const hp = side.hp - taken;
    return h && side.answer.right && hp > 0 ? Math.min(h, side.max - hp) : 0;
  };
  const healMe = healOn(me, toYou);
  const healFoe = healOn(foe, toThem);
  if (healMe) notes.push({ who: "me", text: `Healed ${healMe} HP!` });
  if (healFoe) notes.push({ who: "foe", text: `Healed ${healFoe} HP!` });

  return { toThem, toYou, healMe, healFoe, meAfter: after(me, youBase > 0), foeAfter: after(foe, myBase > 0), notes };
}

/** Second Look: one wrong answer to hide (the first wrong one in a stable shuffle by question id). */
export function wrongToRemove(q: ChoiceStep): string | null {
  const wrong = q.choices.filter((c) => c.id !== q.answer);
  if (q.choices.length < 3 || !wrong.length) return null;
  let h = 0;
  for (const ch of q.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return wrong[h % wrong.length].id;
}

const STOP = new Set(["the", "and", "for", "with", "that", "this", "from", "your", "you", "are", "its", "it's", "than", "into", "more", "less", "most", "only", "not", "but", "what", "which", "when", "have", "has", "was", "were", "will", "just", "they", "them", "their", "there", "about", "over", "each", "every", "some", "same"]);
const tokens = (s: string) => s.toLowerCase().replace(/[^a-z0-9%$.]+/g, " ").split(" ").map((w) => w.replace(/^\.+|\.+$/g, "")).filter(Boolean);
/** Words of the answer options that a clue must not contain: every option's words of 3+ letters, plus any number. */
function bannedWords(q: ChoiceStep): Set<string> {
  const out = new Set<string>();
  for (const c of q.choices) {
    const ws = tokens(c.label);
    // A one-word option is banned whatever it is ("You", "No").
    if (ws.length === 1) out.add(ws[0]);
    for (const w of ws) if ((w.length >= 3 || /\d/.test(w)) && !STOP.has(w)) out.add(w);
  }
  return out;
}

/**
 * Deep Dive: a one-line clue from the lesson's own "why" text, only if it names none of the options and holds no
 * number from them. Tries each sentence; null when no sentence is safe (the move then can't be used on this one).
 * Live questions get no clue: their "why" is built from the live answer.
 */
export function clueFor(q: ChoiceStep): string | null {
  if (q.data || !q.explain) return null;
  const banned = bannedWords(q);
  // Same stem counts too ("wallet" / "wallets", "decentral" / "decentralised").
  const stems = new Set([...banned].filter((w) => w.length >= 5).map((w) => w.slice(0, 5)));
  const sentences = q.explain.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => s.length >= 20 && s.length <= 160);
  for (const s of sentences) {
    const ws = tokens(s);
    if (ws.some((w) => banned.has(w) || /\d/.test(w) || (w.length >= 5 && stems.has(w.slice(0, 5))))) continue;
    return s;
  }
  return null;
}
