import { test } from "node:test";
import assert from "node:assert/strict";
import { pickQuest, QUEST_MAX, QUEST_MIN } from "../src/lib/quest.ts";
import type { Mission, Step } from "../src/lib/lesson/types.ts";

const q = (id: string): Step => ({ kind: "choice", id, phase: "practise", prompt: id, choices: [{ id: "a", label: "A" }, { id: "b", label: "B" }], answer: "a", explain: "" });
const card = (id: string): Step => ({ kind: "card", id, phase: "learn", title: id, body: id });
const mission = (world: string, id: string, n: number): Mission => ({ id, world, kind: "story", title: id, goal: "", steps: [card("c"), ...Array.from({ length: n }, (_, i) => q(`q${i}`))] }) as Mission;

const all = [mission("w1", "w1-a", 6), mission("w1", "w1-b", 6), mission("w2", "w2-a", 6), mission("w3", "w3-a", 6)];

test("only cleared missions, only questions", () => {
  const picks = pickQuest(all, new Set(["w1-a"]), "2026-12-11");
  assert.equal(picks.length, 6); // fewer than 8 learned questions: use them all
  assert.ok(picks.every((p) => p.missionId === "w1-a" && p.step.kind === "choice"));
});

test("8 to 10 questions, mixed across every learned world", () => {
  const picks = pickQuest(all, new Set(["w1-a", "w1-b", "w2-a", "w3-a"]), "2026-12-11");
  assert.ok(picks.length >= QUEST_MIN && picks.length <= QUEST_MAX);
  assert.deepEqual(new Set(picks.map((p) => p.world)), new Set(["w1", "w2", "w3"]));
  assert.equal(new Set(picks.map((p) => p.step.id)).size, picks.length);
});

test("same day = same quest; another day = a new mix", () => {
  const c = new Set(["w1-a", "w1-b", "w2-a", "w3-a"]);
  const ids = (d: string) => pickQuest(all, c, d).map((p) => p.step.id).join();
  assert.equal(ids("2026-12-11"), ids("2026-12-11"));
  assert.notEqual(ids("2026-12-11"), ids("2026-12-12"));
});

test("nothing learned yet: no quest", () => {
  assert.deepEqual(pickQuest(all, new Set(), "2026-12-11"), []);
});

import { applyQuestResult, emptyProgression, migrate } from "../src/lib/progression.ts";

test("quest pays XP once a day and survives a reload", () => {
  const now = new Date("2026-12-11T10:00:00Z");
  const first = applyQuestResult(emptyProgression(), "2026-12-11", 7, 9, now);
  assert.equal(first.award.counted, true);
  assert.equal(first.award.xp, 10 + 7 * 3);
  const again = applyQuestResult(first.state, "2026-12-11", 9, 9, now);
  assert.equal(again.award.xp, 0);
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(first.state))).quests?.["2026-12-11"]?.correct, 7);
});
