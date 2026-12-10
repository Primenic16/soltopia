// The Daily Rival: Nathalie or Dario (owner, 2026-12-10). Female players get Dario, male and
// other players get Nathalie; settings can swap them, but a rival only flirts with their own
// audience (see rivalFlirt.ts). Both are cocky, mock you, and want to be crypto fluent as much
// as you do. Fictional benchmarks, never presented as real online players.
// Art: flat 2D, locked 2026-12-10. Lines: drafts in rivalFlirt.ts, written per picture; they
// tease, never insult the player's money, looks or intelligence, and never give trading advice.
import type { Mood } from "@/content/mentors";
import type { ProgressionState } from "@/lib/progression";
import type { CampaignIndex } from "@/lib/campaign/types";
import { canFlirt, flirtLevel, rivalFor, RIVALS, type FlirtLevel, type RivalId } from "@/content/rivalFlirt";

const MOODS: Mood[] = ["hello", "think", "cheer", "wrong", "proud"];
const art = (rival: RivalId, file: string) => `flat.${rival}.${file.replace(`${rival}_`, "")}`;

/** Where the player is in the story, for the rival's mood. */
export function storyState(p: ProgressionState, campaign: CampaignIndex) {
  const all = campaign.worlds.flatMap((w) => [...w.missions, ...(w.mastery ? [w.mastery] : [])]);
  const cleared = new Set(p.ledger.firstClear);
  const done = all.filter((m) => cleared.has(m.id)).length;
  const worldsDone = campaign.worlds.filter((w) => w.mastery && cleared.has(w.mastery.id)).length;
  return {
    storyProgress: all.length ? done / all.length : 0,
    /** The chapter (world) the player is on, 1-based; capped at the last one. */
    chapter: Math.min(campaign.worlds.length, worldsDone + 1),
  };
}

export type RivalView = {
  id: RivalId;
  name: string;
  /** "she" or "he", for result lines. */
  they: "she" | "he";
  flirts: boolean;
  level: FlirtLevel;
  portrait: string;
  face: string;
  moods: Record<Mood, string>;
  quips: Record<Mood, string>;
  /** For the duel: re-picks picture and line from the run's right-answer streak and misses. */
  live: (s: { streak: number; misses: number }) => { name: string; moods: Record<Mood, string>; quips: Record<Mood, string> };
  /** Results screen: picture and line by outcome for the player. */
  react: Record<"win" | "loss" | "draw", { art: string; line: string }>;
  intro: string;
};

function beats(rival: RivalId, level: FlirtLevel, seed: number) {
  const L = RIVALS[rival].levels[level];
  const moods = Object.fromEntries(MOODS.map((m) => [m, art(rival, L[m].art)])) as Record<Mood, string>;
  const quips = Object.fromEntries(MOODS.map((m) => [m, L[m].lines[Math.abs(seed) % L[m].lines.length]])) as Record<Mood, string>;
  return { moods, quips };
}

/** The player's rival today, at the warmth their story and answers have earned. */
export function rivalView(p: ProgressionState, campaign: CampaignIndex, seed = 0): RivalView {
  const id = rivalFor(p.profile.gender, p.profile.rival);
  const flirts = canFlirt(id, p.profile.gender);
  const { storyProgress } = storyState(p, campaign);
  const at = (streak: number, misses: number) => flirtLevel({ storyProgress, streak, missesInARow: misses, flirts });
  // Arriving: a fresh start (no streak yet) at the warmth the story allows.
  const level = at(0, 0);
  const b = beats(id, level, seed);
  const name = RIVALS[id].name;
  return {
    id,
    name,
    they: id === "dario" ? "he" : "she",
    flirts,
    level,
    portrait: art(id, RIVALS[id].levels[level].hello.art),
    face: `flat.${id}.face`,
    moods: b.moods,
    quips: b.quips,
    live: ({ streak, misses }) => ({ name, ...beats(id, at(streak, misses), seed) }),
    react: {
      win: { art: b.moods.proud, line: b.quips.proud },
      loss: { art: b.moods.wrong, line: b.quips.wrong },
      draw: { art: b.moods.think, line: b.quips.think },
    },
    intro: b.quips.hello,
  };
}
