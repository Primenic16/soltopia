// Your rival warms up to you (owner direction, 2026-12-10): "the more you know answers, and the more
// you progress in the story, the flirtier nathalie becomes." Dario mirrors her ("he has same
// characteristic as nathalie"). Gender is asked before the game: female → Dario, male or other →
// Nathalie (profile.gender, rivalFor). A rival only flirts with their own audience (canFlirt);
// anyone else gets teasing and grudging respect (level 0-1).
// Owner, on the look: "she's still a cocky girl who gradually changes when she sees you progress."
// Every line is written for the exact picture it plays with (see ART), and the rival stays cocky
// at every level: level 3 is cocky-but-soft, never sweet-and-meek.
// DRAFT: lines are placeholders for the owner to approve. PG and clean: playful, never suggestive,
// no swearing, no comments on the player's looks, money or intelligence, no trading advice.
// Art: flat 2D in art/characters_2d/moods/. Not wired into /play yet; art keys are file names.

import type { Mood } from "@/content/mentors";
import secretTip from "./secretTip.json" with { type: "json" };

export type RivalId = "nathalie" | "dario";
export type Gender = "male" | "female" | "other";

/** Owner rule (2026-12-10): "Dario flirts only with people choosing female. Nathalie flirts if it's male or other." */
export const FLIRTS_WITH: Record<RivalId, Gender[]> = { dario: ["female"], nathalie: ["male", "other"] };

/** The rival for this player: the settings override if set, otherwise from gender (null gender → Nathalie). */
export function rivalFor(gender: Gender | null, override: RivalId | null = null): RivalId {
  if (override) return override;
  return gender === "female" ? "dario" : "nathalie";
}

/** True when this rival flirts with this player. Unknown gender: no flirting until asked. */
export const canFlirt = (rival: RivalId, gender: Gender | null) => gender !== null && FLIRTS_WITH[rival].includes(gender);
/** 0 taunting, 1 grudging respect, 2 warming up, 3 cocky but sweet on you. */
export type FlirtLevel = 0 | 1 | 2 | 3;

export type FlirtInput = {
  /** How far the player is through the story, 0 to 1 (e.g. missions done / missions total). */
  storyProgress: number;
  /** Right answers in a row in the current lesson or duel. */
  streak: number;
  /** Wrong answers in a row right now (each one cools the rival down a level). */
  missesInARow: number;
  /** When false (rival doesn't flirt with this player's gender), the level stops at 1: teasing and grudging respect only. Default true. */
  flirts?: boolean;
};

/** Story sets the ceiling; good answers let them reach it; misses push them back toward teasing. */
export function flirtLevel({ storyProgress, streak, missesInARow, flirts = true }: FlirtInput): FlirtLevel {
  const p = Math.min(1, Math.max(0, storyProgress));
  const ceiling = Math.min(flirts ? 3 : 1, p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.75 ? 2 : 3);
  const earned = 1 + Math.floor(Math.max(0, streak) / 3); // 1 to start, +1 every 3 right in a row
  const level = Math.min(ceiling, earned) - Math.max(0, missesInARow);
  return Math.min(3, Math.max(0, level)) as FlirtLevel;
}

/** One beat: the picture and the lines written for that picture. */
type Beat = { art: string; lines: string[] };
type RivalScript = {
  name: string;
  levels: Record<FlirtLevel, Record<Mood, Beat>>;
  /** Chapters 5 and 6 only: hints about the door at the end of the game. */
  door: { art: string; cold: string[]; warm: string[] };
  /** After the final mission, before the card is revealed. */
  doorOpen: { art: string; line: string };
};

export const RIVALS: Record<RivalId, RivalScript> = {
  nathalie: {
    name: "Nathalie",
    levels: {
      0: {
        hello: { art: "nathalie_hello", lines: ["Bye-bye, beginner. Oh, you're staying? Cute.", "Back again? I'll try not to yawn."] },
        think: { art: "nathalie_think", lines: ["Take your time. I already know the answer.", "Tick tock. I finished ages ago."] },
        cheer: { art: "nathalie_cheer", lines: ["Ohoho! One right answer and you think you're me?", "Lucky guess. Enjoy it, it won't last."] },
        wrong: { art: "nathalie_wrong", lines: ["Bleh! Called it.", "Ha! I knew you'd miss that one."] },
        proud: { art: "nathalie_proud", lines: ["Cute. I did that on my first day.", "Not bad. For you."] },
      },
      1: {
        hello: { art: "nathalie_proud", lines: ["You again. Fine. Try to impress me."] },
        think: { art: "nathalie_think", lines: ["Hm. You're actually thinking this through. Interesting."] },
        cheer: { art: "nathalie_flirt_impressed", lines: ["Well, well. Look who did their homework.", "Okay... that one was good. Don't let it go to your head."] },
        wrong: { art: "nathalie_wrong", lines: ["Ha! There's the old you."] },
        proud: { art: "nathalie_flirt_impressed", lines: ["Okay. That was... not terrible. I'm watching you."] },
      },
      2: {
        hello: { art: "nathalie_flirt_wink", lines: ["Hey, rival. Ready to lose? Kidding. Mostly."] },
        think: { art: "nathalie_flirt_impressed", lines: ["Go on, I'm watching. No pressure. Okay, a little pressure."] },
        cheer: { art: "nathalie_flirt_blush", lines: ["Wait, that was right? I mean... obviously. I knew you'd get it.", "Stop being good at this. It's distracting."] },
        wrong: { art: "nathalie_think", lines: ["Hmph. And I was starting to like you."] },
        proud: { art: "nathalie_flirt_wink", lines: ["Not bad, rival. Not bad at all."] },
      },
      3: {
        hello: { art: "nathalie_flirt_wink", lines: ["There you are. Took you long enough. I wasn't waiting. Much."] },
        think: { art: "nathalie_flirt_impressed", lines: ["Take your time. I like watching you work it out. Don't tell anyone I said that."] },
        cheer: { art: "nathalie_flirt_kiss", lines: ["Mwah! What? I'm allowed to celebrate my favourite rival.", "Perfect. Of course. You learned from the best. Me."] },
        wrong: { art: "nathalie_think", lines: ["Even you miss one. Fine, I'll pretend I didn't see it."] },
        proud: { art: "nathalie_flirt_kiss", lines: ["You're good. Really good. Ugh, I hate that I like it."] },
      },
    },
    door: {
      art: "nathalie_flirt_promise",
      cold: ["There's a door at the end of all this. Think you'll ever reach it? Ha.", "I know what's behind the last door. You don't. Yet."],
      warm: ["Finish this and I'll open the door for you. Just for you, don't get excited.", "Something's waiting for you behind that door. Keep going, rival."],
    },
    doorOpen: { art: "nathalie_flirt_kiss", line: "Fine, you earned it. Go on, open it. I'll pretend I'm not proud of you." },
  },
  dario: {
    name: "Dario",
    levels: {
      0: {
        hello: { art: "dario_hello", lines: ["Oh, it's you. Wave bye-bye to your score.", "Back again? Bold."] },
        think: { art: "dario_think", lines: ["Take your time. I'll be over here. Winning.", "Tick tock. I finished ages ago."] },
        cheer: { art: "dario_cheer", lines: ["Slow clap. One right answer. Wow.", "Lucky guess. Enjoy it, it won't last."] },
        wrong: { art: "dario_wrong", lines: ["Too easy. For me, anyway.", "Ha! Called it."] },
        proud: { art: "dario_proud", lines: ["Cute. I did that on my first day.", "Not bad. For you."] },
      },
      1: {
        hello: { art: "dario_proud", lines: ["You again. Fine. Try to impress me."] },
        think: { art: "dario_think", lines: ["Hm. You're actually thinking this through. Interesting."] },
        cheer: { art: "dario_flirt_impressed", lines: ["Well, well. Look who did their homework.", "Okay... that one was good. Don't let it go to your head."] },
        wrong: { art: "dario_wrong", lines: ["And there's the old you."] },
        proud: { art: "dario_flirt_impressed", lines: ["Okay. That was... not terrible. I'm watching you."] },
      },
      2: {
        hello: { art: "dario_flirt_wink", lines: ["Hey, rival. Ready to lose? Kidding. Mostly."] },
        think: { art: "dario_flirt_smile", lines: ["Go on, I'm watching. No pressure. Okay, a little pressure."] },
        cheer: { art: "dario_flirt_impressed", lines: ["Wait, that was right? I mean... obviously. I knew you'd get it.", "Stop being good at this. It's distracting."] },
        wrong: { art: "dario_think", lines: ["Hmph. And I was starting to like you."] },
        proud: { art: "dario_flirt_wink", lines: ["Not bad, rival. Not bad at all."] },
      },
      3: {
        hello: { art: "dario_flirt_hand", lines: ["There you are. Took you long enough. I wasn't waiting. Much."] },
        think: { art: "dario_flirt_smile", lines: ["Take your time. I like watching you work it out. Don't tell anyone I said that."] },
        cheer: { art: "dario_flirt_impressed", lines: ["Perfect. Of course. You learned from the best. Me.", "You're making me look bad. Keep doing it."] },
        wrong: { art: "dario_think", lines: ["Even you miss one. Fine, I'll pretend I didn't see it."] },
        proud: { art: "dario_flirt_wink", lines: ["You're good. Really good. Ugh, I hate that I like it."] },
      },
    },
    door: {
      art: "dario_flirt_bow",
      cold: ["There's a door at the end of all this. Think you'll ever reach it? Ha.", "I know what's behind the last door. You don't. Yet."],
      warm: ["Finish this and I'll open the door for you. Just for you, don't get excited.", "Something's waiting for you behind that door. Keep going, rival."],
    },
    doorOpen: { art: "dario_flirt_bow", line: "After you. You earned it. I'll pretend I'm not proud of you." },
  },
};

/** The rival's picture and line for this moment; `seed` keeps the choice stable across re-renders. */
export function rivalBeat(rival: RivalId, level: FlirtLevel, mood: Mood, seed = 0): { art: string; line: string } {
  const beat = RIVALS[rival].levels[level][mood];
  return { art: beat.art, line: beat.lines[Math.abs(seed) % beat.lines.length] };
}

/** First chapter where the rival starts hinting about the door (owner: from chapter 5 of 6). */
export const DOOR_HINT_FROM_CHAPTER = 5;

/** Chapters 1-4: no promise (null). Chapters 5-6: a hint about the door, warmer at level 2+. */
export function doorHint(rival: RivalId, chapter: number, level: FlirtLevel, seed = 0): { art: string; line: string } | null {
  if (chapter < DOOR_HINT_FROM_CHAPTER) return null;
  const d = RIVALS[rival].door;
  const pool = level >= 2 ? d.warm : d.cold;
  return { art: d.art, line: pool[Math.abs(seed) % pool.length] };
}

/**
 * The one reward, at the END of the game (owner, 2026-12-10): a secret tip card behind a closed door.
 * After the final mission: door scene (RIVALS[r].doorOpen), then the card reveal; store the time in
 * profile.secretTipAt. Tip text lives in secretTip.json: PLACEHOLDER until ChatGPT and the owner
 * write it. Educational only (safety, how things work, good habits), never a trade call, price
 * prediction or financial advice.
 */
export const rivalReward: { title: string; body: string; placeholder: boolean } = secretTip;
