// The "what do you already know?" check on a card: validated, never scored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMission } from "../src/lib/campaign/validate.ts";
import * as engine from "../src/lib/lesson/engine.ts";

const mission = (ask: unknown) => ({
  id: "t-01", kind: "story", title: "T", goal: "G",
  steps: [
    { kind: "card", id: "c1", phase: "learn", title: "Meet Kim", body: "Hi.", ask },
    { kind: "choice", id: "q1", phase: "practise", prompt: "P?", choices: [{ id: "a", label: "A" }, { id: "b", label: "B" }], answer: "a", explain: "E." },
  ],
});

test("ask: a valid level check parses and keeps skipTest", () => {
  const r = parseMission(mission({ prompt: "What do you know?", options: [{ label: "Nothing yet", reply: "Great, we start at the start." }, { label: "A lot", reply: "Try the skip test.", skipTest: true }] }), "t.json", "w");
  assert.ok(r.ok, r.ok ? "" : r.errors.join("\n"));
  const card = r.value.steps[0];
  assert.equal(card.kind, "card");
  assert.equal(card.kind === "card" && card.ask?.options[1].skipTest, true);
});

test("ask: bad shapes are rejected", () => {
  for (const bad of [{ prompt: "Q", options: [{ label: "Only one", reply: "R" }] }, { options: [{ label: "A", reply: "R" }, { label: "B", reply: "R" }] }, { prompt: "Q", options: [{ label: "A" }, { label: "B", reply: "R" }] }]) {
    const r = parseMission(mission(bad), "t.json", "w");
    assert.equal(r.ok, false);
  }
});

test("ask: the level check isn't scored", () => {
  const r = parseMission(mission({ prompt: "Q", options: [{ label: "A", reply: "R" }, { label: "B", reply: "R" }] }), "t.json", "w");
  assert.ok(r.ok);
  let s = engine.start(r.value.steps);
  s = engine.next(s);
  s = engine.answer(s, "a");
  s = engine.next(s);
  assert.equal(engine.score(s).correct, 1);
  assert.equal(engine.score(s).total, 1);
});

test("who: Sollie or Arnold can speak a card's line; 'who' needs a 'say'", () => {
  const m = (card: Record<string, unknown>) => ({ ...mission(undefined), steps: [{ kind: "card", id: "c1", phase: "learn", title: "T", body: "B", ...card }, mission(undefined).steps[1]] });
  const ok = parseMission(m({ who: "arnold", say: "Real numbers only." }), "t.json", "w");
  assert.ok(ok.ok && ok.value.steps[0].kind === "card" && ok.value.steps[0].who === "arnold");
  assert.equal(parseMission(m({ who: "arnold" }), "t.json", "w").ok, false);
  assert.equal(parseMission(m({ who: "pennie", say: "Hi" }), "t.json", "w").ok, false);
});
