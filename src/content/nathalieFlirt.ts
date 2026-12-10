// Nathalie warms up to you (owner direction, 2026-12-10): "the more you know answers, and the more
// you progress in the story, the flirtier nathalie becomes. and she promises to give you something
// once you complete the lesson."
// DRAFT: every line below is a placeholder for the owner to approve. Keep it PG and clean: playful,
// never suggestive, no swearing, no comments on the player's looks, money or intelligence, and no
// trading advice.
// Art: flat 2D expressions in art/characters_2d/moods/ (nathalie_*.png = taunting set,
// nathalie_flirt_*.png = warmer set). Not wired into /play yet; the art keys below are file names.

import type { Mood } from "@/content/mentors";

/** 0 taunting, 1 grudging respect, 2 warming up, 3 sweet on you. */
export type FlirtLevel = 0 | 1 | 2 | 3;

export type FlirtInput = {
  /** How far the player is through the story, 0 to 1 (e.g. missions done / missions total). */
  storyProgress: number;
  /** Right answers in a row in the current lesson or duel. */
  streak: number;
  /** Wrong answers in a row right now (each one cools her down a level). */
  missesInARow: number;
};

/** Story sets the ceiling; good answers let her reach it; misses push her back toward teasing. */
export function flirtLevel({ storyProgress, streak, missesInARow }: FlirtInput): FlirtLevel {
  const p = Math.min(1, Math.max(0, storyProgress));
  const ceiling = p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.75 ? 2 : 3;
  const earned = 1 + Math.floor(Math.max(0, streak) / 3); // 1 to start, +1 every 3 right in a row
  const level = Math.min(ceiling, earned) - Math.max(0, missesInARow);
  return Math.min(3, Math.max(0, level)) as FlirtLevel;
}

/** Expression art per level and moment (file names in art/characters_2d/moods/). */
export const FLIRT_ART: Record<FlirtLevel, Record<Mood, string>> = {
  0: { hello: "nathalie_hello", think: "nathalie_think", cheer: "nathalie_cheer", wrong: "nathalie_wrong", proud: "nathalie_proud" },
  1: { hello: "nathalie_hello", think: "nathalie_flirt_impressed", cheer: "nathalie_flirt_impressed", wrong: "nathalie_wrong", proud: "nathalie_proud" },
  2: { hello: "nathalie_flirt_wink", think: "nathalie_flirt_impressed", cheer: "nathalie_flirt_blush", wrong: "nathalie_think", proud: "nathalie_flirt_wink" },
  3: { hello: "nathalie_flirt_promise", think: "nathalie_flirt_impressed", cheer: "nathalie_flirt_kiss", wrong: "nathalie_think", proud: "nathalie_flirt_kiss" },
};

/** Line pools per level and moment. DRAFT for owner approval. */
export const FLIRT_LINES: Record<FlirtLevel, Record<Mood, string[]>> = {
  0: {
    hello: ["Oh, it's you. Try to keep up.", "Back again? Cute."],
    think: ["Tick tock. I'm already done.", "Take your time. I'll wait. Barely."],
    cheer: ["Hmph. Lucky guess.", "Fine. One point. Don't get used to it."],
    wrong: ["Ha! Called it.", "Oof. That one bit you."],
    proud: ["Not bad. For you."],
  },
  1: {
    hello: ["You again. Okay, show me what you've got."],
    think: ["Hm. You're actually thinking this through."],
    cheer: ["Okay... that was good. Don't let it go to your head.", "Huh. You knew that one."],
    wrong: ["And there it is. Shake it off."],
    proud: ["Alright, I'll admit it. That was decent."],
  },
  2: {
    hello: ["Hey, you. I was hoping you'd show up."],
    think: ["Go on, I believe in you. A little."],
    cheer: ["Stop being so good at this, it's distracting.", "Right again? Now you're just showing off."],
    wrong: ["Aw, so close. You'll get the next one."],
    proud: ["Look at you. Okay, I'm impressed."],
  },
  3: {
    hello: ["There you are. I saved you a seat."],
    think: ["Take your time. I like watching you work it out."],
    cheer: ["You're kind of amazing at this, you know that?", "Perfect. I knew you had it."],
    wrong: ["Hey, even you miss one. Try again, I'll wait."],
    proud: ["You did it. I'm proud of you. Really."],
  },
};

/**
 * The promise: before each of her lessons she teases a reward for finishing it.
 * The owner hasn't decided what the reward is yet. Fill `nathalieReward` when they do;
 * until then the placeholder line is used.
 */
export const nathalieReward: { name: string; description: string } | null = null;

export function promiseLine(level: FlirtLevel): string {
  if (!nathalieReward) {
    // Placeholder until the owner picks the reward.
    return level >= 2 ? "Finish this one and I've got something for you." : "Finish this and maybe, maybe, I'll give you something.";
  }
  return level >= 2
    ? `Finish this one and the ${nathalieReward.name} is yours.`
    : `Finish this and maybe I'll hand over the ${nathalieReward.name}.`;
}

/** Pick a line for this moment; `seed` keeps the choice stable across re-renders. */
export function flirtLine(level: FlirtLevel, mood: Mood, seed = 0): string {
  const pool = FLIRT_LINES[level][mood];
  return pool[Math.abs(seed) % pool.length];
}
