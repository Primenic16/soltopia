// Answer order (critique 2026-12-12, #3): the right answer must not sit in one slot.
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { readContent } from "../src/lib/campaign/readContent.ts";
import { arrangeSteps } from "../src/lib/lesson/arrange.ts";
import type { Step } from "../src/lib/lesson/types.ts";

const choiceSlots = (steps: Step[]) =>
  steps.flatMap((s) => (s.kind === "choice" && s.choices.length > 1 ? [s.choices.findIndex((c) => c.id === s.answer)] : []));

test("same seed, same order; another seed, another order", async () => {
  const r = await readContent(join(import.meta.dirname, "..", "content", "campaign"));
  assert.ok(r.ok);
  const m = [...r.value.missions.values()].find((x) => choiceSlots(x.steps).length >= 5)!;
  assert.deepEqual(arrangeSteps(m.steps, "a"), arrangeSteps(m.steps, "a"));
  const seeds = ["a", "b", "c", "d", "e"].map((s) => JSON.stringify(choiceSlots(arrangeSteps(m.steps, `${m.id}:${s}`))));
  assert.ok(new Set(seeds).size > 1, "different attempts should give different orders");
});

test("arranging keeps every choice and gap chip", async () => {
  const r = await readContent(join(import.meta.dirname, "..", "content", "campaign"));
  assert.ok(r.ok);
  for (const m of r.value.missions.values()) {
    const out = arrangeSteps(m.steps, `${m.id}:1`);
    m.steps.forEach((s, i) => {
      const o = out[i];
      if (s.kind === "choice" && o.kind === "choice") assert.deepEqual([...o.choices].sort((a, b) => a.id.localeCompare(b.id)), [...s.choices].sort((a, b) => a.id.localeCompare(b.id)), `${m.id} ${s.id}`);
      if (s.kind === "fill" && o.kind === "fill") assert.deepEqual([...o.options].sort(), [...s.options].sort(), `${m.id} ${s.id}`);
    });
  }
});

test("no mission puts more than half its right answers in one position", async () => {
  const r = await readContent(join(import.meta.dirname, "..", "content", "campaign"));
  assert.ok(r.ok);
  const bad: string[] = [];
  for (const m of r.value.missions.values()) {
    for (const attempt of [1, 2, 3, 7, 42]) {
      const slots = choiceSlots(arrangeSteps(m.steps, `${m.id}:${attempt}`));
      if (slots.length < 4) continue;
      const counts = new Map<number, number>();
      for (const s of slots) counts.set(s, (counts.get(s) ?? 0) + 1);
      const top = Math.max(...counts.values());
      if (top / slots.length > 0.5) bad.push(`${m.id} attempt ${attempt}: ${top} of ${slots.length} in one slot`);
    }
  }
  assert.deepEqual(bad, []);
});

test("the first gap's word is never the first chip", async () => {
  const r = await readContent(join(import.meta.dirname, "..", "content", "campaign"));
  assert.ok(r.ok);
  for (const m of r.value.missions.values())
    for (const s of arrangeSteps(m.steps, `${m.id}:9`)) if (s.kind === "fill" && s.options.length > 1) assert.notEqual(s.options[0], s.answer[0], `${m.id} ${s.id}`);
});
