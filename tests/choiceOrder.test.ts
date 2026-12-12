// Choices and gap chips are shuffled when a card renders (critique 2026-12-12, #3), so no question
// may depend on where an option sits: no "all/none of the above", "option A", "the first one".
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { readContent } from "../src/lib/campaign/readContent.ts";

const root = join(import.meta.dirname, "..", "content", "campaign");
const POSITIONAL = /\b(all|none|both|neither) of (the )?(above|below)\b|\boption [a-d]\b|\b[a-d] and [a-d]\b|\bthe (first|second|third|last) (one|option|answer|choice)\b/i;

test("no question depends on the order of its choices", async () => {
  const r = await readContent(root);
  if (!r.ok) assert.fail(r.errors.join("\n"));
  const errs: string[] = [];
  for (const m of r.value.missions.values())
    for (const s of m.steps) {
      const texts = s.kind === "choice" ? [s.prompt, ...s.choices.map((c) => c.label)] : s.kind === "fill" ? [s.text, ...s.options] : [];
      for (const t of texts) if (POSITIONAL.test(t)) errs.push(`${m.id} ${s.id}: "${t}"`);
    }
  assert.deepEqual(errs, []);
});
