// Sollie's feedback lines, by roast level (set on the roast meter; savage is 18+ only).
// WORKING COPY: ChatGPT writes the final voice. Roasts tease the answer,
// never the player's money, looks or intelligence, and never give trading advice.
import type { RoastLevel } from "@/lib/progression";
import { RIVALS, type RivalId } from "./rivalFlirt";

import { CHEEKY_RIGHT, CHEEKY_WRONG, GENTLE_RIGHT, GENTLE_WRONG, SAVAGE_RIGHT, SAVAGE_WRONG } from "./roasts";

type Lines = { right: readonly string[]; wrong: readonly string[] };

export const SOLLIE_LINES: Record<RoastLevel, Lines> = {
  gentle: { right: GENTLE_RIGHT, wrong: GENTLE_WRONG },
  cheeky: { right: CHEEKY_RIGHT, wrong: CHEEKY_WRONG },
  savage: { right: SAVAGE_RIGHT, wrong: SAVAGE_WRONG },
};

/** Deterministic pick so the same question shows the same line (no hydration flicker). */
export function sollieLine(level: RoastLevel, right: boolean, seed: string, rival: RivalId = "nathalie"): string {
  const pool = SOLLIE_LINES[level][right ? "right" : "wrong"];
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return withRival(pool[h % pool.length], rival);
}

/** Fills in the player's own rival from the save (critique 2026-12-12, #5: "Nathalie" showed for Dario players). */
export function withRival(line: string, rival: RivalId): string {
  const he = rival === "dario";
  return line
    .replaceAll("{rival}", RIVALS[rival].name)
    .replaceAll("{He}", he ? "He" : "She")
    .replaceAll("{him}", he ? "him" : "her")
    .replaceAll("{his}", he ? "his" : "her");
}

/** Sollie's greeting on My Sollie. WORKING COPY for ChatGPT. */
export function sollieGreeting(level: RoastLevel, ctx: { name: string | null; streak: number; cleared: number }): string {
  const who = ctx.name ?? "you";
  if (ctx.cleared === 0) return { gentle: `Hi ${who}! Ready for our first mission?`, cheeky: `So, ${who}. Zero missions. Bold start.`, savage: `${who}, the Atlas won't find itself. Neither will your first star.` }[level];
  if (ctx.streak >= 3) return { gentle: `${ctx.streak} days in a row. I'm proud of you.`, cheeky: `${ctx.streak}-day streak. Who are you and what did you do with ${who}?`, savage: `${ctx.streak} days straight. Fine. I'm mildly impressed.` }[level];
  return { gentle: `Nice to see you, ${who}. Shall we keep going?`, cheeky: `Back again, ${who}? The charts missed you. Kind of.`, savage: `Oh, it's ${who}. The market didn't wait for you, by the way.` }[level];
}
