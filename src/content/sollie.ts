// Sollie's feedback lines, by roast level (set on the roast meter; savage is 18+ only).
// WORKING COPY: ChatGPT writes the final voice. Roasts tease the answer,
// never the player's money, looks or intelligence, and never give trading advice.
import type { RoastLevel } from "../lib/progression.ts";

import { CHEEKY_RIGHT, CHEEKY_WRONG, GENTLE_RIGHT, GENTLE_WRONG, SAVAGE_RIGHT, SAVAGE_WRONG } from "./roasts.ts";

type Lines = { right: readonly string[]; wrong: readonly string[] };

export const SOLLIE_LINES: Record<RoastLevel, Lines> = {
  gentle: { right: GENTLE_RIGHT, wrong: GENTLE_WRONG },
  cheeky: { right: CHEEKY_RIGHT, wrong: CHEEKY_WRONG },
  savage: { right: SAVAGE_RIGHT, wrong: SAVAGE_WRONG },
};

/** Lines that name a topic only play in worlds that teach it (critique 2026-12-12: no candle jokes in the barter lesson). */
export const TOPIC: Record<string, RegExp> = {
  charts: /\b(candles?|candlesticks?|wicks?|charts?|support|resistance|moving average|bull market|bear market|dip)\b/i,
  wallets: /\b(wallets?|seed phrase|gas fees?)\b/i,
  scams: /\b(rug pull|rugged)\b/i,
};
const WORLD_TOPICS: Record<string, readonly string[]> = {
  "crypto-basics": [],
  "wallets-safety": ["wallets", "scams"],
  "market-fundamentals": ["charts"],
  "reading-charts": ["charts"],
  "risk-strategy": ["charts", "scams"],
  "solana-onchain": ["wallets", "scams"],
};
export const topicsOf = (line: string) => Object.keys(TOPIC).filter((t) => TOPIC[t].test(line));

/**
 * Deterministic pick so the same question shows the same line (no hydration flicker).
 * `world`: topic lines only play in their own world; without one, only generic lines.
 * `rival`: fills {rival} (the rival from the save). Falls back to "your rival".
 */
export function sollieLine(level: RoastLevel, right: boolean, seed: string, ctx: { world?: string; rival?: string | null } = {}): string {
  const ok = WORLD_TOPICS[ctx.world ?? ""] ?? [];
  const all = SOLLIE_LINES[level][right ? "right" : "wrong"];
  const pool = all.filter((l) => topicsOf(l).every((t) => ok.includes(t)));
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const line = (pool.length ? pool : all)[h % (pool.length || all.length)].replace(/\{rival\}/g, ctx.rival || "your rival");
  return line.charAt(0).toUpperCase() + line.slice(1);
}

/** Sollie's greeting on My Sollie. WORKING COPY for ChatGPT. */
export function sollieGreeting(level: RoastLevel, ctx: { name: string | null; streak: number; cleared: number }): string {
  const who = ctx.name ?? "you";
  if (ctx.cleared === 0) return { gentle: `Morning, ${who}. Feeling better? The case starts today.`, cheeky: `So, ${who}. Zero clues so far. Bold start, partner.`, savage: `${who}, the raiders won't catch themselves. Neither will your first star.` }[level];
  if (ctx.streak >= 3) return { gentle: `${ctx.streak} days on the case. My notes say you're getting good.`, cheeky: `${ctx.streak}-day streak. The raiders should be nervous. A little.`, savage: `${ctx.streak} days straight. Fine. I'm mildly impressed.` }[level];
  return { gentle: `Good to see you, ${who}. Let's check the chain.`, cheeky: `Back again, ${who}? Another gold mask turned up last night.`, savage: `Oh, it's ${who}. The raiders didn't take a day off, by the way.` }[level];
}
