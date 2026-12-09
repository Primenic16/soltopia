// Match, order, fill and bar-pick: scoring and authoring rules.
import { test } from "node:test";
import assert from "node:assert/strict";
import { answer, isCorrect, start } from "../src/lib/lesson/engine.ts";
import { parseMission } from "../src/lib/campaign/validate.ts";
import type { BarPickStep, FillStep, MatchStep, OrderStep } from "../src/lib/lesson/types.ts";

const base = { phase: "practise" as const, prompt: "p", explain: "e" };
const match: MatchStep = { kind: "match", id: "m", ...base, pairs: [{ left: "Phantom", right: "Solana" }, { left: "MetaMask", right: "EVM" }, { left: "Ledger", right: "Hardware" }] };
const order: OrderStep = { kind: "order", id: "o", ...base, items: ["Bitcoin", "Ethereum", "Solana"] };
const fill: FillStep = { kind: "fill", id: "f", ...base, text: "Bitcoin is ___ than Solana.", options: ["bigger", "smaller"], answer: ["bigger"] };
const bars: BarPickStep = { kind: "bar-pick", id: "b", ...base, bars: [{ label: "A", value: 1, display: "1" }, { label: "B", value: 3, display: "3" }], answer: 1 };

test("match is right only when every left item is paired with its own right item", () => {
  assert.ok(isCorrect(match, "0,1,2"));
  assert.ok(!isCorrect(match, "1,0,2"));
});

test("order is right only in the exact order", () => {
  assert.ok(isCorrect(order, "0,1,2"));
  assert.ok(!isCorrect(order, "0,2,1"));
});

test("fill checks every blank", () => {
  assert.ok(isCorrect(fill, JSON.stringify(["bigger"])));
  assert.ok(!isCorrect(fill, JSON.stringify(["smaller"])));
});

test("bar-pick checks the bar index", () => {
  assert.ok(isCorrect(bars, 1));
  assert.ok(!isCorrect(bars, 0));
});

test("new kinds go through the lesson engine like any question", () => {
  let s = start([match, order]);
  s = answer(s, "1,0,2");
  assert.equal(s.feedback?.correct, false);
  assert.equal(s.queue.length, 3, "a missed match comes back once");
});

test("authored match, order and fill are validated", () => {
  const ok = parseMission(
    {
      id: "x-01",
      kind: "story",
      title: "T",
      goal: "G",
      steps: [
        { kind: "match", id: "q1", phase: "practise", prompt: "Match", explain: "e", pairs: [{ left: "a", right: "1" }, { left: "b", right: "2" }] },
        { kind: "order", id: "q2", phase: "practise", prompt: "Order", explain: "e", items: ["x", "y", "z"], ends: ["First", "Last"] },
        { kind: "fill", id: "q3", phase: "practise", prompt: "Fill", explain: "e", text: "A ___ B ___", options: ["1", "2", "3"], answer: ["1", "3"] },
      ],
    },
    "f.json",
    "w",
  );
  assert.ok(ok.ok, JSON.stringify(ok));

  const bad = parseMission(
    {
      id: "x-02",
      kind: "story",
      title: "T",
      goal: "G",
      steps: [
        { kind: "match", id: "q1", phase: "practise", prompt: "Match", explain: "e", pairs: [{ left: "a", right: "1" }] },
        { kind: "fill", id: "q2", phase: "practise", prompt: "Fill", explain: "e", text: "No blanks", options: ["1", "2"], answer: ["1"] },
      ],
    },
    "f.json",
    "w",
  );
  assert.ok(!bad.ok);
  const errs = (bad as { errors: string[] }).errors.join("\n");
  assert.match(errs, /2 to 5 "pairs"/);
  assert.match(errs, /1 to 3 blanks/);
});
