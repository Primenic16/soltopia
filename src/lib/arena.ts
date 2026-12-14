// Arena (owner 2026-12-13): a timed quiz battle. "You can fight against the 6 world mentors as soon as
// you unlock them", "you have 10 secs to give an answer", "when you win, you earn $TOPIA", "beating them
// unlocks $Topia and special gear that boosts your $TOPIA earnings". Plan: notes ARENA_PLAN.md.
// Scoring: faster right answers score more (lead's reading of the owner; being confirmed).
// Mentor fights run on this device, like missions. Player-vs-player (later) is scored on the server.
import { grant, readTopia, type TopiaState } from "./topia.ts";
import { LAIR_VILLAINS, villain, type Villain, type VillainId } from "../content/villains.ts";

/**
 * Shows the Arena: the Arena tab (it replaces the Rival tab; the Daily Rival moves inside the Arena) and the map's
 * Arena landmark. On in every build since the owner's "deploy everything lemme test" (2026-12-13). To hide it
 * again, build with NEXT_PUBLIC_ARENA=off. /play/arena works either way.
 */
export const ARENA_READY = process.env.NEXT_PUBLIC_ARENA !== "off";

/** The story (docs/STORY.md): Rug Mountain, villains, the intro, wrecked mentor homes, and whole worlds. Same gate as
 *  the Arena. */
export const STORY_READY = ARENA_READY;

export const ARENA = {
  /** No question cap (owner 2026-12-13: "KEEP ASKING QUESTIONS TILL HP DRAINS"): a fight goes on until one side
   *  is at 0 HP. The server sends up to `batch` different questions and they repeat if a fight outlasts them.
   *  Every exchange deals at least minPoints or missHit, so a fight always ends; `maxTurns` is only a safety net
   *  (then the most HP left wins). */
  batch: 30,
  /** A world needs at least this many questions for a fight. */
  minQuestions: 7,
  maxTurns: 250,
  /** An islander fires its power within the first this-many questions. */
  powerWindow: 7,
  secondsPerQuestion: 10,
  /** Damage for a right answer with the whole 10 s left; shrinks with time, never below `minPoints`.
   *  Scaled (lead 2026-12-13) so that with no question cap a typical fight lasts about 8-12 questions: simulated
   *  with a player right 60-75% of the time against every mentor, villain and islander (median 8-12 for most; 6-7 for the
   *  fortress fights, which hit hardest). Was 1000/100/150, which gave 4-9. */
  maxPoints: 650,
  minPoints: 65,
  firstWin: 150,
  rematchWin: 20,
  rematchPaidPerDay: 3,
  /** Battle look (owner 2026-12-13, "Pokémon-style"): each side starts with this much HP. */
  hp: 2500,
  /** A wrong answer or a timeout lets the opponent land at least this much. */
  missHit: 100,
} as const;

/**
 * One exchange of the battle. Your right answer hits the opponent for your points (faster = harder).
 * Their right answer hits you for theirs. If you miss or run out of time, their hit lands for at least
 * ARENA.missHit, even if they missed too.
 */
export function exchange(youRight: boolean, youMs: number, themRight: boolean, themMs: number): { toThem: number; toYou: number } {
  const toThem = points(youRight, youMs);
  const theirs = points(themRight, themMs);
  return { toThem, toYou: youRight ? theirs : Math.max(theirs, ARENA.missHit) };
}

/** HP left after the damage dealt so far, never below 0. */
/** HP left from a starting HP (mentors and starters: ARENA.hp; paid characters have more, see TIER_HP). */
export const hpLeft = (damageTaken: number, max: number = ARENA.hp) => Math.max(0, max - damageTaken);

/** Points for one answer: 0 if wrong or out of time; otherwise more the faster it came. */
export function points(correct: boolean, msUsed: number, limit: number = ARENA.secondsPerQuestion * 1000): number {
  if (!correct || msUsed >= limit) return 0;
  const left = (limit - Math.max(0, msUsed)) / limit;
  return Math.max(ARENA.minPoints, Math.round(ARENA.maxPoints * left));
}

/** How a mentor plays: chance of a right answer, and how many seconds they usually take. */
export type BotProfile = { accuracy: number; fastS: number; slowS: number };

/** Gear a mentor drops on your first win (designer's docs/characters/ARENA_GEAR.md on creator-heads, draft
 *  2026-12-13). Each boosts $TOPIA from its own world's lessons. Their extra perks (weekly streak save,
 *  refunds, chart time, Rival bonus) wait for the owner's OK and aren't built. */
export type Gear = { id: string; name: string; boostPct: number; what: string; /** Icon (creator-heads 4fc53c0f, QC pass): art/items/gear/final → public/art/flat/items/gear. */ icon: string };

/** Up to this many gear items worn at once; their boosts add up to at most GEAR_CAP_PCT. */
export const GEAR_SLOTS = 2;
export const GEAR_CAP_PCT = 25;

export type ArenaMentor = { world: string; bot: BotProfile; gear: Gear };

/** One per world, in campaign order: each later mentor is sharper and quicker. */
export const ARENA_MENTORS: ArenaMentor[] = [
  { world: "crypto-basics", bot: { accuracy: 0.55, fastS: 5, slowS: 9 }, gear: { icon: "/art/flat/items/gear/w1_ellie_brush.webp", id: "gear:crypto-basics", name: "Ellie's Golden Brush", boostPct: 10, what: "+10% $TOPIA from World 1 lessons" } },
  { world: "wallets-safety", bot: { accuracy: 0.62, fastS: 4.5, slowS: 8.5 }, gear: { icon: "/art/flat/items/gear/w2_bernie_whistle.webp", id: "gear:wallets-safety", name: "Bernie's Lifeguard Whistle", boostPct: 10, what: "+10% $TOPIA from World 2 lessons" } },
  { world: "market-fundamentals", bot: { accuracy: 0.68, fastS: 4, slowS: 8 }, gear: { icon: "/art/flat/items/gear/w3_ali_scale.webp", id: "gear:market-fundamentals", name: "Ali's Brass Market Scale", boostPct: 10, what: "+10% $TOPIA from World 3 lessons" } },
  { world: "reading-charts", bot: { accuracy: 0.74, fastS: 3.5, slowS: 7.5 }, gear: { icon: "/art/flat/items/gear/w4_kim_compass.webp", id: "gear:reading-charts", name: "Kim's Drafting Compass", boostPct: 10, what: "+10% $TOPIA from World 4 lessons" } },
  { world: "risk-strategy", bot: { accuracy: 0.8, fastS: 3, slowS: 7 }, gear: { icon: "/art/flat/items/gear/w5_paul_knight.webp", id: "gear:risk-strategy", name: "Paul's Ivory Knight", boostPct: 10, what: "+10% $TOPIA from World 5 lessons" } },
  { world: "solana-onchain", bot: { accuracy: 0.86, fastS: 2.5, slowS: 6 }, gear: { icon: "/art/flat/items/gear/w6_ravi_visor.webp", id: "gear:solana-onchain", name: "Ravi's Neon Visor", boostPct: 10, what: "+10% $TOPIA from World 6 lessons" } },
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
export type ArenaState = { wins: number; losses: number; draws: number; /** Worn gear ids, at most GEAR_SLOTS. */ gear: string[]; paid?: { day: string; n: number }; /** Rug Mountain villains beaten (content/villains.ts ids). */ villains?: string[] };

export function readArena(t: TopiaState): ArenaState {
  const a = (t.arena ?? {}) as Partial<ArenaState> & { gear?: unknown };
  // Before 2026-12-13 one gear id was stored as a string.
  const gear = typeof a.gear === "string" ? [a.gear] : Array.isArray(a.gear) ? a.gear.filter((g): g is string => typeof g === "string") : [];
  const villains = Array.isArray(a.villains) ? a.villains.filter((v): v is string => typeof v === "string") : [];
  return { wins: a.wins ?? 0, losses: a.losses ?? 0, draws: a.draws ?? 0, ...(a.paid ? { paid: a.paid } : {}), gear: gear.slice(0, GEAR_SLOTS), ...(villains.length ? { villains } : {}) };
}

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
      state: { ...paid, owned: [...paid.owned, m.gear.id], arena: { ...tally, gear: tally.gear.length < GEAR_SLOTS ? [...tally.gear, m.gear.id] : tally.gear } },
      award: { topia: ARENA.firstWin, gear: m.gear, firstWin: true, capped: false },
    };
  }
  const n = a.paid?.day === today ? a.paid.n : 0;
  if (n >= ARENA.rematchPaidPerDay) return { state: { ...t, arena: tally }, award: { ...none, capped: true } };
  const paid = grant(t, { topia: ARENA.rematchWin, chest: null, lines: [{ label: "Arena rematch win", topia: ARENA.rematchWin }] }, `arena-${world}-${now.getTime()}`, now);
  return { state: { ...paid, arena: { ...tally, paid: { day: today, n: n + 1 } } }, award: { topia: ARENA.rematchWin, gear: null, firstWin: false, capped: false } };
}

/** Puts owned gear on, or takes it off if worn. With both slots full, the item worn longest comes off. */
export function toggleGear(t0: TopiaState, gearId: string): TopiaState {
  const t = readTopia(t0);
  const a = readArena(t);
  if (!t.owned.includes(gearId)) return t;
  const gear = a.gear.includes(gearId) ? a.gear.filter((g) => g !== gearId) : [...a.gear, gearId].slice(-GEAR_SLOTS);
  return { ...t, arena: { ...a, gear } };
}

/** Worn gear's boost to $TOPIA from a lesson in `world`, as a percentage (each item boosts its own world; capped). */
export function gearBoostPct(t: TopiaState, world: string | undefined): number {
  const tt = readTopia(t);
  const sum = readArena(tt)
    .gear.filter((id) => tt.owned.includes(id))
    .map((id) => ARENA_MENTORS.find((m) => m.gear.id === id))
    .reduce((s, m) => s + (m && m.world === world ? m.gear.boostPct : 0), 0);
  return Math.min(GEAR_CAP_PCT, sum);
}

/**
 * Mentor reactions in battle (owner 2026-12-13). The designer draws full-body poses on the same canvas
 * and feet line as full.webp, at public/art/flat/mentors/<mentor>/battle/<pose>.webp. A pose shows only
 * once it is listed here (image QC pass); anything else falls back to full.webp, so poses can land one
 * mentor at a time.
 */
export type BattlePose = "idle" | "think" | "hit" | "cheer" | "ko" | "win";
export const BATTLE_POSES: Exclude<BattlePose, "idle">[] = ["think", "hit", "cheer", "ko", "win"];
// QC 2026-12-13: all 30 pass (creator-heads 9b25a8be; Kim's redrawn cheer 57114d1b).
// "idle" is the ready stance (battle/ready.webp, creator-heads cc409b78; Ravi's redrawn hand a6a00a6e): all 6 pass.
export const MENTOR_POSES_READY: Record<string, readonly BattlePose[]> = {
  ellie: ["think", "hit", "cheer", "ko", "win", "idle"],
  bernie: ["think", "hit", "cheer", "ko", "win", "idle"],
  ali: ["think", "hit", "cheer", "ko", "win", "idle"],
  kim: ["think", "hit", "cheer", "ko", "win", "idle"],
  paul: ["think", "hit", "cheer", "ko", "win", "idle"],
  ravi: ["think", "hit", "cheer", "ko", "win", "idle"],
};
/** A passed pose standing in for one still being redrawn (QC's call). Empty: all 30 have passed. */
export const POSE_STAND_IN: Record<string, Partial<Record<BattlePose, BattlePose>>> = {};

/**
 * Which pose the mentor holds. Before your answer: thinking until their own answer is in, then idle.
 * After it: knocked out or winning if an HP bar hit 0, else hurt if they took the bigger hit,
 * cheering if they dealt it, idle if nobody was hit.
 */
export function battlePose(s: { reveal: boolean; botDone: boolean; toThem: number; toYou: number; foeHp: number; myHp: number }): BattlePose {
  if (!s.reveal) return s.botDone ? "idle" : "think";
  if (s.foeHp === 0) return "ko";
  if (s.myHp === 0) return "win";
  if (!s.toThem && !s.toYou) return "idle";
  return s.toThem >= s.toYou ? "hit" : "cheer";
}

/** The pose's file if it has passed QC, else null (show full.webp). */
export function poseArt(mentor: string, pose: BattlePose): string | null {
  const ready = MENTOR_POSES_READY[mentor] ?? [];
  const use = ready.includes(pose) ? pose : POSE_STAND_IN[mentor]?.[pose];
  // The idle pose is the ready stance; its file is ready.webp.
  return use && ready.includes(use) ? `/art/flat/mentors/${mentor}/battle/${use === "idle" ? "ready" : use}.webp` : null;
}

// ---------- Islanders (owner 2026-12-13): fight the player characters as bots ----------
// Same match rules as mentor fights. Starters have no power; every other islander fires their CoinGecko
// superpower once a match. Rewards are small and share the mentor rematch cap (no new economy).

/** Islander bots by tier: about as sharp as the mentors of Worlds 1 to 4. */
export const ISLANDER_BOT: Record<0 | 1 | 2 | 3, BotProfile> = {
  0: { accuracy: 0.55, fastS: 5, slowS: 9 },
  1: { accuracy: 0.62, fastS: 4.5, slowS: 8.5 },
  2: { accuracy: 0.7, fastS: 4, slowS: 8 },
  3: { accuracy: 0.78, fastS: 3.5, slowS: 7.5 },
};

/** The one question an islander fires their power on: never the first or the last, so it lands mid-fight. */
export function botPowerTurn(seed: string, n: number): number {
  if (n < 3) return Math.max(0, n - 1);
  return 1 + Math.floor(seeded(`${seed}|power`)() * (n - 2));
}

/** The bot's answers for a match. With a power, the power question is answered right (the power helped);
 *  that's the only change, and it happens on one question at most. */
export function islanderAnswers(bot: BotProfile, seed: string, n: number, hasPower: boolean): { correct: boolean; ms: number; power: boolean }[] {
  const rand = seeded(`${seed}|bot`);
  const turn = hasPower ? botPowerTurn(seed, Math.min(n, ARENA.powerWindow)) : -1;
  return Array.from({ length: n }, (_, k) => {
    const a = botAnswer(bot, rand);
    // The power turn is when the bot may fire its battle move (lib/battleMoves.ts); the move itself decides
    // whether it helps the answer (Second Look and Deep Dive do).
    return k === turn ? { ...a, power: true } : { ...a, power: false };
  });
}

/** Records an islander fight: a win pays ARENA.rematchWin, on the same daily cap as mentor rematches. */
export function applyIslanderFight(t0: TopiaState, outcome: ArenaOutcome, today: string, now: Date): { state: TopiaState; award: ArenaAward } {
  const t = readTopia(t0);
  const a = readArena(t);
  const tally: ArenaState = { ...a, wins: a.wins + (outcome === "win" ? 1 : 0), losses: a.losses + (outcome === "loss" ? 1 : 0), draws: a.draws + (outcome === "draw" ? 1 : 0) };
  const none: ArenaAward = { topia: 0, gear: null, firstWin: false, capped: false };
  if (outcome !== "win") return { state: { ...t, arena: tally }, award: none };
  const n = a.paid?.day === today ? a.paid.n : 0;
  if (n >= ARENA.rematchPaidPerDay) return { state: { ...t, arena: tally }, award: { ...none, capped: true } };
  const paid = grant(t, { topia: ARENA.rematchWin, chest: null, lines: [{ label: "Arena islander win", topia: ARENA.rematchWin }] }, `arena-islander-${now.getTime()}`, now);
  return { state: { ...paid, arena: { ...tally, paid: { day: today, n: n + 1 } } }, award: { topia: ARENA.rematchWin, gear: null, firstWin: false, capped: false } };
}

// ---------- Rug Mountain (owner-approved story, docs/STORY.md, 2026-12-13) ----------
// Beat a world's mentor → that world's villain's lair opens. All six lairs → the Shadow Syndicate (the fortress gate).
// The Syndicate → The Masked Council, the big boss. Same match engine; villains are sharper than their world's mentor and have more HP.

export const VILLAIN_REWARD = {
  /** First win over a lair villain: "stolen $TOPIA returned". */
  lair: 250,
  gate: 500,
  /** The big boss: and the ending (homes rebuilt, party, credits). */
  boss: 1000,
} as const;

/** Starting HP: villains outlast mentors. */
export const VILLAIN_HP: Record<Villain["kind"], number> = { lair: 3000, gate: 4000, boss: 5000 };

/** Each lair villain plays a notch above their world's mentor; the Syndicate above the last mentor; the boss is the
 *  sharpest and fastest in the game. */
export function villainBot(v: Villain): BotProfile {
  if (v.kind === "gate") return { accuracy: 0.92, fastS: 2, slowS: 5 };
  if (v.kind === "boss") return { accuracy: 0.94, fastS: 1.5, slowS: 4.5 };
  const m = arenaMentor(v.world ?? "")!.bot;
  return { accuracy: Math.min(0.92, m.accuracy + 0.07), fastS: Math.max(2, m.fastS - 0.5), slowS: Math.max(5, m.slowS - 0.5) };
}

export const villainsBeaten = (t: TopiaState): string[] => readArena(readTopia(t)).villains ?? [];
export const mentorBeaten = (t: TopiaState, world: string) => {
  const m = arenaMentor(world);
  return !!m && readTopia(t).owned.includes(m.gear.id);
};

/** Is this villain's fight open? Lairs: their world's mentor beaten. The Syndicate: all six lairs. The boss: the Syndicate. */
export function villainOpen(t: TopiaState, id: VillainId): boolean {
  const v = villain(id);
  if (!v) return false;
  const beaten = villainsBeaten(t);
  if (v.kind === "lair") return mentorBeaten(t, v.world ?? "");
  if (v.kind === "gate") return LAIR_VILLAINS.every((l) => beaten.includes(l.id));
  return beaten.includes("syndicate");
}

export type VillainAward = ArenaAward & { villain: VillainId; caught: boolean };

/**
 * Records a villain fight. First win: VILLAIN_REWARD for its kind ("stolen $TOPIA returned"), and the villain is
 * caught for good (the mentor's home is restored, the True Story card unlocks). Later wins: ARENA.rematchWin on
 * the shared daily cap. A fight that isn't open yet records the tally and pays nothing.
 */
export function applyVillainFight(t0: TopiaState, id: VillainId, outcome: ArenaOutcome, today: string, now: Date): { state: TopiaState; award: VillainAward } {
  const t = readTopia(t0);
  const a = readArena(t);
  const v = villain(id);
  const tally: ArenaState = { ...a, wins: a.wins + (outcome === "win" ? 1 : 0), losses: a.losses + (outcome === "loss" ? 1 : 0), draws: a.draws + (outcome === "draw" ? 1 : 0) };
  const none: VillainAward = { topia: 0, gear: null, firstWin: false, capped: false, villain: id, caught: (a.villains ?? []).includes(id) };
  if (!v || outcome !== "win" || !villainOpen(t, id)) return { state: { ...t, arena: tally }, award: none };
  if (!(a.villains ?? []).includes(id)) {
    const pay = VILLAIN_REWARD[v.kind];
    const paid = grant(t, { topia: pay, chest: null, lines: [{ label: `${v.name} caught: stolen $TOPIA returned`, topia: pay }] }, `villain-first-${id}`, now);
    return { state: { ...paid, arena: { ...tally, villains: [...(a.villains ?? []), id] } }, award: { topia: pay, gear: null, firstWin: true, capped: false, villain: id, caught: true } };
  }
  const n = a.paid?.day === today ? a.paid.n : 0;
  if (n >= ARENA.rematchPaidPerDay) return { state: { ...t, arena: tally }, award: { ...none, capped: true } };
  const paid = grant(t, { topia: ARENA.rematchWin, chest: null, lines: [{ label: "Rug Mountain rematch win", topia: ARENA.rematchWin }] }, `villain-${id}-${now.getTime()}`, now);
  return { state: { ...paid, arena: { ...tally, paid: { day: today, n: n + 1 } } }, award: { ...none, topia: ARENA.rematchWin } };
}
