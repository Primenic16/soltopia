// Moment cards (owner 2026-12-14): a big moment (mission cleared, world mastered, badge earned, Arena win,
// streak milestone, new islander) pops a small card that offers to share it on X, as in Onchain Rivals.
// This file is the pure part: what counts as a moment, which one to show, and the post text.
// The card itself is components/play/MomentCard.tsx. Each moment shows once ever (its key is remembered),
// one card at a time, and small moments wait out a cooldown so the game never nags.
import type { ProgressionState } from "./progression.ts";
import type { CampaignIndex } from "./campaign/types.ts";
import { worldComplete } from "./campaign/unlocks.ts";
import { isEarned, type AchievementDef } from "./achievements.ts";
import { villainsBeaten } from "./arena.ts";
import { readTopia } from "./topia.ts";
import { PLAYERS, charArt, ownsChar, type MilestoneFacts, type PlayerChar } from "../content/players.ts";

export type MomentKind = "world" | "badge" | "islander" | "arena" | "streak" | "mission";

export type Moment = {
  /** Remembered once shown or skipped, so the same moment never pops twice. */
  key: string;
  kind: MomentKind;
  /** Small label over the title. */
  eyebrow: string;
  title: string;
  line: string;
  /** An art slot id (content/assets.ts) or an image path. Existing art only. */
  art: { slot: string } | { src: string };
  /** First sentence of the X post. */
  brag: string;
};

/** Bigger moments win when several land at once; they also skip the cooldown. */
const RANK: MomentKind[] = ["world", "badge", "islander", "arena", "streak", "mission"];
const BIG = new Set<MomentKind>(["world", "badge", "islander"]);
/** Small moments (missions, Arena wins, streaks) show at most once in this window. */
export const MOMENT_COOLDOWN_MS = 4 * 60_000;
/** Streak lengths worth a card. */
export const STREAK_MARKS = [3, 7, 14, 30, 50, 100, 200, 365];

/** Milestone facts from the save (which characters a milestone has unlocked). */
export function milestoneFacts(campaign: CampaignIndex | null, p: ProgressionState): MilestoneFacts | null {
  if (!campaign) return null;
  return {
    worldsDone: campaign.worlds.filter((w) => worldComplete(w, p)).map((w) => w.num),
    rivalWins: Object.values(p.rival).filter((r) => r.outcome === "win").length,
    councilBeaten: villainsBeaten(readTopia(p.topia)).includes("mastermind"),
  };
}

export const islanderMoment = (c: PlayerChar): Moment => ({
  key: `islander:${c.id}`,
  kind: "islander",
  eyebrow: "New islander",
  title: `${c.name} joined your crew`,
  line: `You can play as ${c.name} now.`,
  art: { src: charArt(c) },
  brag: `${c.name} just joined my crew on Soltopia.`,
});

/** An Arena win against one opponent (mentor, islander or villain). Once per opponent. A villain is caught. */
export const arenaMoment = (foe: { key: string; name: string; art: Moment["art"]; villain?: boolean }): Moment => ({
  key: `arena:${foe.key}`,
  kind: "arena",
  eyebrow: foe.villain ? "Villain caught" : "Arena win",
  title: foe.villain ? `Caught ${foe.name}` : `Beat ${foe.name} in the Arena`,
  line: foe.villain ? "The stolen $TOPIA goes back to the island." : "Fast, right answers won the fight.",
  art: foe.art,
  brag: foe.villain ? `I just caught ${foe.name} in the Soltopia Arena.` : `I just beat ${foe.name} in the Soltopia Arena.`,
});

/** Everything that became true between two saves, biggest first. */
export function detectMoments(before: ProgressionState, after: ProgressionState, campaign: CampaignIndex, achievements: AchievementDef[]): Moment[] {
  const out: Moment[] = [];
  for (const w of campaign.worlds) {
    if (worldComplete(w, after) && !worldComplete(w, before))
      out.push({
        key: `world:${w.id}`,
        kind: "world",
        eyebrow: `World ${w.num} mastered`,
        title: w.title,
        line: "Every lesson here is done. The next world is waiting.",
        art: { src: `/art/flat/worlds/${w.id}.webp` },
        brag: `I just mastered World ${w.num}, ${w.title}, on Soltopia.`,
      });
    for (const m of w.missions)
      if (after.missions[m.id] && !before.missions[m.id])
        out.push({
          key: `mission:${m.id}`,
          kind: "mission",
          eyebrow: "Mission cleared",
          title: m.title,
          line: `${w.title}, mission ${m.num}.`,
          art: { slot: "sollie.levelup" },
          brag: `I just cleared "${m.title}" on Soltopia.`,
        });
  }
  const mastery = Object.fromEntries(campaign.worlds.map((w) => [w.id, w.mastery?.id ?? null]));
  for (const a of achievements)
    if (isEarned(a, after, mastery) && !isEarned(a, before, mastery))
      out.push({ key: `badge:${a.id}`, kind: "badge", eyebrow: "Badge earned", title: a.title, line: a.description, art: { slot: a.art }, brag: `I just earned the "${a.title}" badge on Soltopia.` });
  for (const n of STREAK_MARKS)
    if (before.streak < n && after.streak >= n)
      out.push({ key: `streak:${n}`, kind: "streak", eyebrow: "Streak", title: `${n} days in a row`, line: "Come back tomorrow to keep it going.", art: { slot: "sollie.levelup" }, brag: `${n} days in a row learning crypto on Soltopia.` });
  const f0 = milestoneFacts(campaign, before), f1 = milestoneFacts(campaign, after);
  const own0 = readTopia(before.topia).owned, own1 = readTopia(after.topia).owned;
  for (const c of PLAYERS) if (c.tier > 0 && ownsChar(own1, c, f1) && !ownsChar(own0, c, f0)) out.push(islanderMoment(c));
  return sortMoments(out);
}

export const sortMoments = (ms: Moment[]) => [...ms].sort((a, b) => RANK.indexOf(a.kind) - RANK.indexOf(b.kind));

/**
 * Which moment to show now, if any. `seen` are keys already shown or skipped; `lastAt` is when the last
 * card opened (ms); `open` is true while a card is on screen (cards never stack).
 */
export function pickMoment(moments: Moment[], seen: ReadonlySet<string>, lastAt: number, now: number, open: boolean): Moment | null {
  if (open) return null;
  const top = sortMoments(moments.filter((m) => !seen.has(m.key)))[0];
  if (!top) return null;
  if (!BIG.has(top.kind) && now - lastAt < MOMENT_COOLDOWN_MS) return null;
  return top;
}

/** The handle every post tags (the game's maker). */
export const MAKER_HANDLE = "@primenic_eth";

/** The X post for a moment: what happened, what Soltopia is, the tag. The link is added by shareUrl. */
// An empty line between sentences reads better on X (owner 2026-12-14).
export const postText = (m: Moment) => [m.brag, `It's a free game that teaches crypto with Sollie the dodo, made by ${MAKER_HANDLE}.`, "Game money only. Play:"].join("\n\n");
