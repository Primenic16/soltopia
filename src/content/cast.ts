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
