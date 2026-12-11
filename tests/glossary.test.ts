// "Taught before it's asked": every key term in content/campaign/glossary.json must be
// explained on a learn card of the mission that teaches it, before any question there uses it,
// and no question in an earlier mission (or an earlier live step that needs it) may use it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { readContent } from "../src/lib/campaign/readContent.ts";
import type { Step } from "../src/lib/lesson/types.ts";

type Term = { term: string; aliases?: string[]; taughtIn: string; live?: string[] };

const root = join(import.meta.dirname, "..", "content", "campaign");

function matcher(t: Term): RegExp {
  const words = [t.term, ...(t.aliases ?? [])].map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`(^|[^\\p{L}\\p{N}])(${words.join("|")})(?=$|[^\\p{L}\\p{N}])`, "iu");
}

/** What the player reads before answering (explains come after, so they don't count). */
function questionText(s: Step): string {
  switch (s.kind) {
    case "card":
    case "live":
      return "";
    case "match":
      return [s.prompt, ...s.pairs.flatMap((p) => [p.left, p.right])].join("\n");
    case "order":
      return [s.prompt, ...s.items, ...(s.ends ?? [])].join("\n");
    case "fill":
      return [s.prompt, s.text, ...s.options].join("\n");
    case "choice":
      return [s.prompt, ...s.choices.map((c) => c.label)].join("\n");
    default:
      return (s as { prompt?: string }).prompt ?? "";
  }
}

test("glossary: every key term is taught before it's asked", async () => {
  const r = await readContent(root);
  if (!r.ok) assert.fail(r.errors.join("\n"));
  const { index, missions } = r.value;
  const order = index.worlds.flatMap((w) => [...w.missions, ...(w.mastery ? [w.mastery] : [])].map((m) => m.id));
  const pos = new Map(order.map((id, i) => [id, i]));
  const terms: Term[] = JSON.parse(await readFile(join(root, "glossary.json"), "utf8"));
  assert.ok(terms.length > 0, "glossary.json is empty");

  const errs: string[] = [];
  const seen = new Set<string>();
  for (const t of terms) {
    if (seen.has(t.term)) errs.push(`"${t.term}" is listed twice`);
    seen.add(t.term);
    const re = matcher(t);
    const at = pos.get(t.taughtIn);
    const home = missions.get(t.taughtIn);
    if (at === undefined || !home) {
      errs.push(`"${t.term}": taughtIn "${t.taughtIn}" is not a mission`);
      continue;
    }

    // Taught on a learn card, before the first question in that mission that uses it.
    const cardAt = home.steps.findIndex((s) => s.kind === "card" && s.phase === "learn" && re.test(`${s.title}\n${s.body}`));
    const firstAsk = home.steps.findIndex((s) => re.test(questionText(s)));
    if (cardAt < 0) errs.push(`"${t.term}": no learn card in ${t.taughtIn} explains it`);
    else if (firstAsk >= 0 && firstAsk < cardAt) errs.push(`"${t.term}": ${t.taughtIn} asks ${home.steps[firstAsk].id} before card ${home.steps[cardAt].id} teaches it`);

    // Never asked in an earlier mission, by an authored question or a live step that needs it.
    for (const id of order.slice(0, at)) {
      const m = missions.get(id)!;
      for (const s of m.steps) {
        if (re.test(questionText(s))) errs.push(`"${t.term}": asked in ${id} ${s.id}, but taught later in ${t.taughtIn}`);
        if (s.kind === "live" && t.live?.some((l) => l === s.challenge || l === `${s.challenge}:${s.focus ?? ""}`))
          errs.push(`"${t.term}": live step ${s.challenge}${s.focus ? `:${s.focus}` : ""} in ${id} needs it, but it's taught later in ${t.taughtIn}`);
      }
    }
  }
  if (errs.length) assert.fail(`\n- ${errs.join("\n- ")}`);
  console.log(`  ${terms.length} terms checked`);
});
