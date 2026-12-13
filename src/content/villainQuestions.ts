// Scam-topic questions for each Rug Mountain fight (docs/STORY.md). The lessons session writes these; until then
// every set is empty and villain fights use their world's lesson questions only. Don't invent curriculum here.
// Format: the same ChoiceStep as lessons (src/lib/lesson/types.ts): kind "choice", prompt, choices, answer.
// Up to 2 are mixed into each fight (the summit's set can hold phishing and signing-safety questions).
import type { ChoiceStep } from "../lib/lesson/types.ts";
import type { VillainId } from "./villains.ts";

export const VILLAIN_QUESTIONS: Record<VillainId, ChoiceStep[]> = {
  nocoin: [],
  "vault-ghost": [],
  "rug-rascal": [],
  "stable-wizard": [],
  "yield-baron": [],
  "exchange-king": [],
  syndicate: [],
  satoshi: [],
};

/** How many of a villain's own questions go into one fight. */
export const VILLAIN_QUESTIONS_PER_FIGHT = 2;
