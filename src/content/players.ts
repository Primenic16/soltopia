// Ready-made player characters (owner 2026-12-13, "Yes, send it"; designer creator-heads 0572106d).
// They replace the layered creator: each character is ONE whole drawing, so nothing can misalign.
// Pick one of the two free starters at the start; unlock the others with $TOPIA or a milestone.
// Sources: docs/characters/PLAYER_CAST.md (names, trading styles) and PLAYER_PERKS.md (tiers, prices,
// milestones). Powers and perks from PLAYER_PERKS.md are not wired yet: this file is the roster only.
//
// Behind CAST_READY (off until image QC passes the final cut-outs in players/final/). With it off, the
// app keeps the layered creator exactly as before.
import type { PlayerBase } from "./playerLook.ts";

export const CAST_READY = true;

export type Tier = 0 | 1 | 2 | 3;
export type Milestone = { kind: "world"; num: number } | { kind: "rivalWins"; count: number } | { kind: "council" };
export type PlayerChar = {
  id: string;
  /** Art file stem: art/characters_2d/players/final/<file>.png → public/art/flat/players/<file>.webp */
  file: string;
  name: string;
  /** How the drawing presents; sets the player's gender (and so the rival) like the creator's base did. */
  base: PlayerBase;
  /** Trading style, from PLAYER_CAST.md. */
  style: string;
  tier: Tier;
  /** Also unlocked for free by this milestone (PLAYER_PERKS.md). */
  milestone?: Milestone;
  /** Only earned, never sold (Dario and Nathalie join your crew after the Masked Council, docs/STORY.md). */
  earned?: true;
  /** Full art path when it isn't in players/ (the rivals keep their own drawings). */
  art?: string;
};

/** $TOPIA per tier: 500 / 1,000 / 2,500 (owner 2026-12-13, with the coin-linked stats). "they shouldn't be too cheap". About 1½, 3½ and 7½ hours of missions
 *  (~330 $TOPIA an hour; the whole ~7½-hour campaign pays ~2,600). Game money only; tune here. */
export const TIER_PRICE: Record<Tier, number> = { 0: 0, 1: 500, 2: 1000, 3: 2500 };

/** Arena HP per tier (owner 2026-12-13: "make the hp higher the higher the tier"). +5% a tier, as in ARENA.md (100/105/110/115). Starters match the mentors.
 *  2,500. Tune here. */
export const TIER_HP: Record<Tier, number> = { 0: 2500, 1: 2625, 2: 2750, 3: 2875 };

export const PLAYERS: PlayerChar[] = [
  { id: "alex", file: "00_alex", base: "male", name: "Alex", style: "Free starter", tier: 0 },
  { id: "sam", file: "00_sam", base: "female", name: "Rachel", style: "Free starter", tier: 0 },
  { id: "finn", file: "04_finn", base: "male", name: "Finn", style: "The nervous newbie", tier: 1, milestone: { kind: "world", num: 1 } },
  { id: "mateo", file: "02_mateo", base: "male", name: "Mateo", style: "The hype guy", tier: 1 },
  { id: "leila", file: "09_leila", base: "female", name: "Leila", style: "The bargain hunter", tier: 1 },
  { id: "diego", file: "12_diego", base: "male", name: "Diego", style: "The joker", tier: 1 },
  { id: "hana", file: "13_hana", base: "female", name: "Hana", style: "The minimalist", tier: 1 },
  { id: "aiko", file: "01_aiko", base: "female", name: "Aiko", style: "The planner", tier: 2 },
  { id: "priya", file: "05_priya", base: "female", name: "Priya", style: "The researcher", tier: 2 },
  { id: "sofia", file: "07_sofia", base: "female", name: "Sofia", style: "The risk-taker", tier: 3 },
  { id: "noah", file: "10_noah", base: "male", name: "Noah", style: "The surfer", tier: 2 },
  { id: "mei", file: "11_mei", base: "female", name: "Mei", style: "The prodigy", tier: 2 },
  { id: "kofi", file: "06_kofi", base: "male", name: "Kofi", style: "The patient grandpa", tier: 2, milestone: { kind: "world", num: 4 } },
  { id: "amara", file: "03_amara", base: "female", name: "Amara", style: "The calm pro", tier: 3 },
  { id: "jun", file: "08_jun", base: "male", name: "Jun", style: "The chart nerd", tier: 3 },
  { id: "jaylen", file: "14_jaylen", base: "male", name: "Jaylen", style: "The gym bro", tier: 3 },
  { id: "valentina", file: "15_valentina", base: "female", name: "Valentina", style: "The hustler", tier: 3 },
  { id: "tane", file: "16_tane", base: "male", name: "Tane", style: "The protector", tier: 3 },
  { id: "rico", file: "17_rico", base: "male", name: "Rico", style: "The baller", tier: 3, milestone: { kind: "rivalWins", count: 10 } },
  // The rival newcomers (owner 2026-12-13, docs/STORY.md): after the Masked Council falls, your rival joins your
  // crew and BOTH become playable, free. Earned only, never in the shop. Tier 3 HP, like the other endgame names.
  { id: "dario", file: "dario", base: "male", name: "Dario", style: "The chart show-off", tier: 3, milestone: { kind: "council" }, earned: true, art: "/art/flat/rivals/dario/full.webp" },
  { id: "nathalie", file: "nathalie", base: "female", name: "Nathalie", style: "The bookworm", tier: 3, milestone: { kind: "council" }, earned: true, art: "/art/flat/rivals/nathalie/full.webp" },
];

const BY_ID = new Map(PLAYERS.map((c) => [c.id, c]));
export const playerChar = (id: string | undefined | null) => (id ? BY_ID.get(id) : undefined);
export const STARTERS = PLAYERS.filter((c) => c.tier === 0);
/** Characters the shop sells (earned ones are never for sale). */
export const SOLD = PLAYERS.filter((c) => c.tier > 0 && !c.earned);
/** The look's character, or the starter that matches its base (Rachel for female, Alex for male; her id stays "sam"). */
export const charOf = (look: { base: PlayerBase; character?: string }) =>
  playerChar(look.character) ?? STARTERS.find((c) => c.base === look.base) ?? STARTERS[0];
export const charKey = (id: string) => `player:${id}`;
/** $TOPIA to unlock; 0 for starters and for earned characters (they can't be bought). */
export const charPrice = (c: PlayerChar) => (c.earned ? 0 : TIER_PRICE[c.tier]);
export const charHp = (c: PlayerChar) => TIER_HP[c.tier];
export const charArt = (c: PlayerChar) => c.art ?? `/art/flat/players/${c.file}.webp`;
/** The drawings are portrait 2:3 (1024x1536 drafts; finals keep the ratio). */
export const CHAR_RATIO = 2 / 3;

/**
 * Back views for the Arena (you seen from behind, facing the opponent). Only image-QC'd ones
 * (creator-heads 2f35539a, QC 2026-12-13: all 19). A character missing here falls back to the front view.
 */
export const BACK_READY = new Set(["alex", "sam", "aiko", "amara", "finn", "leila", "mei", "diego", "hana", "jaylen", "valentina", "tane", "rico", "kofi", "sofia", "jun", "noah", "priya", "mateo"]);
export const charBackArt = (c: PlayerChar) => (BACK_READY.has(c.id) ? `/art/flat/players/back/${c.file}.webp` : null);

/** What the milestone check needs: cleared world numbers, the Daily Rival win count, and the Masked Council beaten. */
export type MilestoneFacts = { worldsDone: number[]; rivalWins: number; councilBeaten?: boolean };
export function milestoneMet(m: Milestone | undefined, f: MilestoneFacts | null): boolean {
  if (!m || !f) return false;
  if (m.kind === "council") return f.councilBeaten === true;
  return m.kind === "world" ? f.worldsDone.includes(m.num) : f.rivalWins >= m.count;
}
export function milestoneText(m: Milestone): string {
  if (m.kind === "council") return "Joins your crew after you beat the Masked Council";
  return m.kind === "world" ? `Free when you finish World ${m.num}` : `Free after ${m.count} Daily Rival wins`;
}

/** Starters are free; others are bought (`player:<id>` in the $TOPIA ledger) or earned by a milestone. */
export function ownsChar(owned: string[], c: PlayerChar, f: MilestoneFacts | null): boolean {
  return c.tier === 0 || owned.includes(charKey(c.id)) || milestoneMet(c.milestone, f);
}
