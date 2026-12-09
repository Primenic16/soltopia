// Sollie's feedback lines, by roast level (set in the profile).
// WORKING COPY: ChatGPT writes the final voice. Roasts tease the answer,
// never the player's money, looks or intelligence, and never give trading advice.
import type { RoastLevel } from "@/lib/progression";

type Lines = { right: string[]; wrong: string[] };

export const SOLLIE_LINES: Record<RoastLevel, Lines> = {
  gentle: {
    right: ["Nice one!", "You've got it.", "Exactly right."],
    wrong: ["Close. Have a look at why.", "Not this time. You'll see it again later.", "Good try. Here's the trick."],
  },
  cheeky: {
    right: ["Look at you, reading markets.", "Okay, okay. I'm a little impressed.", "Correct. Don't let it go to your head."],
    wrong: ["Bold choice. Wrong, but bold.", "The chart disagrees with you.", "Hmm. I'll pretend I didn't see that."],
  },
  savage: {
    right: ["Even a dodo saw that one. Well done.", "Correct. Mark the date.", "Finally. I was getting old."],
    wrong: ["I've seen coconuts read charts better.", "That answer just went extinct.", "Wow. No. Read the explanation, twice."],
  },
};

/** Deterministic pick so the same question shows the same line (no hydration flicker). */
export function sollieLine(level: RoastLevel, right: boolean, seed: string): string {
  const pool = SOLLIE_LINES[level][right ? "right" : "wrong"];
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return pool[h % pool.length];
}

/** Sollie's greeting on My Sollie. WORKING COPY for ChatGPT. */
export function sollieGreeting(level: RoastLevel, ctx: { name: string | null; streak: number; cleared: number }): string {
  const who = ctx.name ?? "you";
  if (ctx.cleared === 0) return { gentle: `Hi ${who}! Ready for our first mission?`, cheeky: `So, ${who}. Zero missions. Bold start.`, savage: `${who}, the Atlas won't find itself. Neither will your first star.` }[level];
  if (ctx.streak >= 3) return { gentle: `${ctx.streak} days in a row. I'm proud of you.`, cheeky: `${ctx.streak}-day streak. Who are you and what did you do with ${who}?`, savage: `${ctx.streak} days straight. Fine. I'm mildly impressed.` }[level];
  return { gentle: `Nice to see you, ${who}. Shall we keep going?`, cheeky: `Back again, ${who}? The charts missed you. Kind of.`, savage: `Oh, it's ${who}. The market didn't wait for you, by the way.` }[level];
}
