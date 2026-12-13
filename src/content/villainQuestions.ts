// Scam-topic questions for each Rug Mountain fight (docs/STORY.md), written by the lessons session:
// content/villains/<id>.json (lessons-depth 5100cc48, status "draft"; tests/villains.test.ts keeps them valid).
// Same ChoiceStep shape as lessons, so /api/arena serves them like mentor questions and arrangeSteps reorders the answers.
import type { ChoiceStep } from "../lib/lesson/types.ts";
import type { Villain, VillainId } from "./villains.ts";
import nocoin from "../../content/villains/nocoin.json" with { type: "json" };
import vaultGhost from "../../content/villains/vault-ghost.json" with { type: "json" };
import rugRascal from "../../content/villains/rug-rascal.json" with { type: "json" };
import stableWizard from "../../content/villains/stable-wizard.json" with { type: "json" };
import yieldBaron from "../../content/villains/yield-baron.json" with { type: "json" };
import exchangeKing from "../../content/villains/exchange-king.json" with { type: "json" };
import syndicate from "../../content/villains/syndicate.json" with { type: "json" };

type VillainSet = { id: string; questions: unknown[] };
const sets: VillainSet[] = [nocoin, vaultGhost, rugRascal, stableWizard, yieldBaron, exchangeKing, syndicate];

const BY_ID = Object.fromEntries(sets.map((s) => [s.id, s.questions as ChoiceStep[]]));
/** The Masked Council has no set of its own yet: its "hacker topics" are the Syndicate's set (docs/STORY.md). */
export const VILLAIN_QUESTIONS = { ...BY_ID, mastermind: BY_ID.syndicate } as Record<VillainId, ChoiceStep[]>;

/** How many of a villain's own questions go into the first seven of a fight. The rest come from lessons and live data. */
export const VILLAIN_QUESTIONS_PER_FIGHT: Record<Villain["kind"], number> = { lair: 3, gate: 5, boss: 4 };
