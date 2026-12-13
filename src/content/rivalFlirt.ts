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
  /** Chapters 5 and 6 only: hints about the summit and the masked ones (the old 'door', story 2026-12-13). */
  door: { art: string; cold: string[]; warm: string[] };
  /** After the final mission, before the card is revealed. */
  doorOpen: { art: string; line: string };
};

export const RIVALS: Record<RivalId, RivalScript> = {
  nathalie: {
    name: "Nathalie",
    levels: {
      0: {
        hello: { art: "nathalie_hello", lines: ["Oh, you're still on the case? Cute. I've found three clues already.", "Back again? The raiders are laughing at you. I can hear them from here."] },
        think: { art: "nathalie_think", lines: ["Take your time. I'll catch the next raider while you think.", "Tick tock. Real hunters answer fast."] },
        cheer: { art: "nathalie_cheer", lines: ["Ohoho! One right answer and you think you're a detective?", "Lucky guess. The raiders won't be that kind."] },
        wrong: { art: "nathalie_wrong", lines: ["Bleh! That's exactly what the raiders want you to pick.", "Ha! I knew you'd fall for that one."] },
        proud: { art: "nathalie_proud", lines: ["Cute. I solved that on my first night here.", "Not bad. For a beach rescue."] },
      },
      1: {
        hello: { art: "nathalie_proud", lines: ["You again. Fine. Show me what you've found."] },
        think: { art: "nathalie_think", lines: ["Hm. You're actually thinking like a detective. Interesting."] },
        cheer: { art: "nathalie_flirt_impressed", lines: ["Well, well. Look who did their homework.", "Okay... that one was good. Don't let it go to your head."] },
        wrong: { art: "nathalie_wrong", lines: ["Ha! There's the old you. The raiders would love that."] },
        proud: { art: "nathalie_flirt_impressed", lines: ["Okay. That was... not terrible. Maybe the raiders should worry."] },
      },
      2: {
        hello: { art: "nathalie_flirt_wink", lines: ["Hey, rival. Race you to the next lair? Kidding. Mostly."] },
        think: { art: "nathalie_flirt_impressed", lines: ["Go on, I'm watching. The raiders probably are too."] },
        cheer: { art: "nathalie_flirt_blush", lines: ["Wait, that was right? I mean... obviously. I knew you'd get it.", "Stop being good at this. I want the credit."] },
        wrong: { art: "nathalie_think", lines: ["Hmph. And I was starting to think we'd catch them together."] },
        proud: { art: "nathalie_flirt_wink", lines: ["Not bad, rival. Not bad at all."] },
      },
      3: {
        hello: { art: "nathalie_flirt_wink", lines: ["There you are. I wasn't waiting. Much. Any news from the mountain?"] },
        think: { art: "nathalie_flirt_impressed", lines: ["Take your time. I like watching you work it out. Don't tell Sollie I said that."] },
        cheer: { art: "nathalie_flirt_kiss", lines: ["Mwah! What? I'm allowed to celebrate my favourite rival.", "Perfect. Of course. You learned from the best. Me."] },
        wrong: { art: "nathalie_think", lines: ["Even you miss one. Fine, I'll pretend I didn't see it."] },
        proud: { art: "nathalie_flirt_kiss", lines: ["You're good. Really good. Ugh, you might reach the summit before me."] },
      },
    },
    door: {
      art: "nathalie_flirt_promise",
      cold: ["Someone sits at the top of that mountain. Think you'll ever reach them? Ha.", "I've heard whispers about the summit. Masks. Gold ones. You haven't. Yet."],
      warm: ["When you reach the summit, I want to be there. Just to watch, don't get excited.", "They say nobody has ever seen their faces. Go and be the first, rival."],
    },
    doorOpen: { art: "nathalie_flirt_kiss", line: "Fine. You caught them, not me. I'm on your crew now. Don't make it weird." },
  },
  dario: {
    name: "Dario",
    levels: {
      0: {
        hello: { art: "dario_hello", lines: ["Oh, it's Sollie's little partner. I've found more clues than you.", "Back again? Bold. The raiders aren't scared of you."] },
        think: { art: "dario_think", lines: ["Take your time. I'll be halfway up the mountain.", "Tick tock. Real hunters answer fast."] },
        cheer: { art: "dario_cheer", lines: ["Slow clap. One right answer. Detective of the year.", "Lucky guess. The raiders won't be that kind."] },
        wrong: { art: "dario_wrong", lines: ["Too easy. That's the raiders' favourite answer.", "Ha! Called it."] },
        proud: { art: "dario_proud", lines: ["Cute. I solved that on my first night here.", "Not bad. For a beach rescue."] },
      },
      1: {
        hello: { art: "dario_proud", lines: ["You again. Fine. Show me what you've found."] },
        think: { art: "dario_think", lines: ["Hm. You're actually thinking like a detective. Interesting."] },
        cheer: { art: "dario_flirt_impressed", lines: ["Well, well. Look who did their homework.", "Okay... that one was good. Don't let it go to your head."] },
        wrong: { art: "dario_wrong", lines: ["And there's the old you. The raiders would love that."] },
        proud: { art: "dario_flirt_impressed", lines: ["Okay. That was... not terrible. Maybe the raiders should worry."] },
      },
      2: {
        hello: { art: "dario_flirt_wink", lines: ["Hey, rival. Race you to the next lair? Kidding. Mostly."] },
        think: { art: "dario_flirt_smile", lines: ["Go on, I'm watching. The raiders probably are too."] },
        cheer: { art: "dario_flirt_impressed", lines: ["Wait, that was right? I mean... obviously. I knew you'd get it.", "Stop being good at this. I want the credit."] },
        wrong: { art: "dario_think", lines: ["Hmph. And I was starting to think we'd catch them together."] },
        proud: { art: "dario_flirt_wink", lines: ["Not bad, rival. Not bad at all."] },
      },
      3: {
        hello: { art: "dario_flirt_hand", lines: ["There you are. I wasn't waiting. Much. Any news from the mountain?"] },
        think: { art: "dario_flirt_smile", lines: ["Take your time. I like watching you work it out. Don't tell Sollie I said that."] },
        cheer: { art: "dario_flirt_impressed", lines: ["Perfect. Of course. You learned from the best. Me.", "You're making me look bad. Keep doing it."] },
        wrong: { art: "dario_think", lines: ["Even you miss one. Fine, I'll pretend I didn't see it."] },
        proud: { art: "dario_flirt_wink", lines: ["You're good. Really good. Ugh, you might reach the summit before me."] },
      },
    },
    door: {
      art: "dario_flirt_bow",
      cold: ["Someone sits at the top of that mountain. Think you'll ever reach them? Ha.", "I've heard whispers about the summit. Masks. Gold ones. You haven't. Yet."],
      warm: ["When you reach the summit, I want to be there. Just to watch, don't get excited.", "They say nobody has ever seen their faces. Go and be the first, rival."],
    },
    doorOpen: { art: "dario_flirt_bow", line: "After you, hero. You caught them. Count me in your crew." },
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
