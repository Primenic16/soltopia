// Mission layout (owner, 2026-12-11): learn in short blocks with quick questions between them,
// then a review of the whole mission at the end. Mastery challenges are exempt.
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { readContent } from "../src/lib/campaign/readContent.ts";
import { isQuestion } from "../src/lib/lesson/types.ts";

const root = join(import.meta.dirname, "..", "content", "campaign");

test("layout: at most 3 cards in a row, quick questions between blocks, a 4-6 question review at the end", async () => {
  const r = await readContent(root);
  if (!r.ok) assert.fail(r.errors.join("\n"));
  const errs: string[] = [];
  for (const m of r.value.missions.values()) {
    if (m.kind !== "story") continue;
    const steps = m.steps;
    // 1. Never more than 3 learn cards in a row (the recap is outside the learn blocks).
    let run = 0;
    for (const s of steps) {
      if (s.kind === "card" && s.id !== "recap") {
        run++;
        if (run > 3) errs.push(`${m.id}: more than 3 cards in a row (at ${s.id})`);
      } else run = 0;
    }
    // 2. Each block of cards is followed by 1-2 quick questions, except the last block, which is
    //    followed by its quick questions plus the review (so 5 to 8 questions in all).
    const lastCard = steps.map((s, i) => (s.kind === "card" && s.id !== "recap" ? i : -1)).reduce((a, b) => Math.max(a, b), -1);
    for (let i = 0; i < steps.length; i++) {
      const s = steps[i];
      if (s.kind !== "card" || s.id === "recap") continue;
      const next = steps[i + 1];
      if (next && next.kind === "card" && next.id !== "recap") continue; // still inside the block
      let q = 0;
      for (let j = i + 1; j < steps.length && steps[j].kind !== "card"; j++) if (isQuestion(steps[j])) q++;
      if (i === lastCard) {
        const after = steps.slice(i + 1).filter(isQuestion).length;
        if (after < 5 || after > 8) errs.push(`${m.id}: after the last card, expected 1-2 quick questions plus a 4-6 question review (5-8 in all), found ${after}`);
      } else if (q < 1 || q > 2) errs.push(`${m.id}: block ending at ${s.id} needs 1-2 quick questions, found ${q}`);
    }
  }
  assert.deepEqual(errs, []);
});
