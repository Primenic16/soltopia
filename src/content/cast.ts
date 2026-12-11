// Who's who on Soltopia, for the cast page and the islander pop-ins in lessons.
// Islander facts come only from the lesson text (side-session note islanders_plan.md, 2026-12-11);
// their looks were designed and approved on 2026-12-11 (QC pass 2bafe63).

export type IslanderId = "lea" | "kemi" | "ben" | "mia" | "tomas" | "cousin" | "buyer";
export type IslanderMood = "full" | "worried" | "relieved" | "thankful";

export const ISLANDERS: { id: IslanderId; name: string; about: string; match: RegExp }[] = [
  { id: "lea", name: "Lea", about: "Buys art from Ellie, gets paid in USDC and trades her first coins.", match: /\bLea\b/ },
  { id: "kemi", name: "Kemi", about: "The island's baker. Her bread sells out by 9 am.", match: /\bKemi\b/ },
  { id: "ben", name: "Ben", about: "Sends his first test payment, then finds two coins called USDC.", match: /\bBen\b/ },
  { id: "mia", name: "Mia", about: "Learns the hard way about \"5% a day\" offers and memecoins.", match: /\bMia\b/ },
  { id: "tomas", name: "Tomas", about: "Always says his coin went up more than yours.", match: /\bTomas\b/ },
  { id: "cousin", name: "Paul's cousin", about: "Brags that his memecoin rose 300% this month.", match: /Paul's cousin|Paul’s cousin/ },
  { id: "buyer", name: "Ellie's overseas buyer", about: "Pays Ellie for her art in crypto, from far away.", match: /overseas buyer|Ellie's buyer|Ellie’s buyer/ },
];

export const islanderArt = (id: IslanderId, mood: IslanderMood = "full") => `flat.islander.${id}.${mood}`;

/** Islanders a card's text mentions, in the order they appear (max 2). */
export function islandersIn(text: string): IslanderId[] {
  return ISLANDERS.map((i) => ({ id: i.id, at: text.search(i.match) }))
    .filter((x) => x.at >= 0)
    .sort((a, b) => a.at - b.at)
    .slice(0, 2)
    .map((x) => x.id);
}

// ---------------------------------------------------------------------------------------------
// Characters on lesson cards (owner, 2026-12-11: "I want the characters to appear more in the
// explanations"). Any mentor or islander the card's text names pops in with their picture;
// for mentors the expression follows the text ("Ellie's eyes light up" → cheer).
import { MENTORS, type Mood } from "./mentors.ts";

export type CardCharacter = { key: string; name: string; about: string; art: string; kind: "mentor" | "islander" };

const MOOD_CUES: [Mood, RegExp][] = [
  ["cheer", /\b(light(s)? up|grin(s|ning)?|beam(s|ing)?|laugh(s|ing)?|cheer(s)?|claps?|delighted|smil(es|ing)|excited|thrilled)\b/i],
  ["wrong", /\b(frown(s)?|wince(s)?|sigh(s)?|shakes? (his|her|their) head|worried|groan(s)?|shudder(s)?)\b/i],
  ["think", /\b(think(s)?|wonder(s)?|frowns? at|squint(s)?|taps? (his|her|their) chin|pause(s)?)\b/i],
];

/** The mood a sentence about a character suggests (hello when nothing does). */
export function moodFor(text: string, name: string): Mood {
  const near = text.split(/(?<=[.!?])\s+/).filter((s) => s.includes(name)).join(" ");
  for (const [mood, cue] of MOOD_CUES) if (cue.test(near)) return mood;
  return "hello";
}

/** Mentors and islanders a card's text names, in order of appearance (max 2). `skip` = the mentor already speaking on the card. */
export function charactersIn(text: string, skip?: string): CardCharacter[] {
  const found: (CardCharacter & { at: number })[] = [];
  for (const m of Object.values(MENTORS)) {
    if (m.name === skip) continue;
    const at = text.search(new RegExp(`\\b${m.name}\\b(?!['’]s (overseas )?buyer)`));
    if (at >= 0) found.push({ key: `mentor-${m.name}`, name: m.name, about: m.role.split(",")[0], art: m.moods[moodFor(text, m.name)] ?? m.face, kind: "mentor", at });
  }
  for (const i of ISLANDERS) {
    const at = text.search(i.match);
    if (at >= 0) found.push({ key: i.id, name: i.name, about: i.about, art: islanderArt(i.id), kind: "islander", at });
  }
  return found.sort((a, b) => a.at - b.at).slice(0, 2).map(({ at: _at, ...c }) => c);
}
