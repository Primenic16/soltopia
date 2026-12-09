// Validates the real content in content/campaign. Run alone: npm run content:check
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { readContent } from "../src/lib/campaign/readContent.ts";

test("content/campaign is valid", async () => {
  const r = await readContent(join(import.meta.dirname, "..", "content", "campaign"));
  if (!r.ok) assert.fail(`\n- ${r.errors.join("\n- ")}`);
  const { index, missions } = r.value;
  const live = index.worlds.filter((w) => w.status === "live");
  console.log(`  ${index.worlds.length} worlds (${live.length} live), ${missions.size} missions, ${[...missions.values()].reduce((n, m) => n + m.steps.length, 0)} steps`);
  for (const w of index.worlds) console.log(`  ${w.num}. ${w.title} [${w.status}] ${w.missions.length} missions${w.mastery ? " + mastery" : ""}`);
});
