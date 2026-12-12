import { test } from "node:test";
import assert from "node:assert/strict";
import { SOLLIE_LINES, sollieLine, topicsOf } from "../src/content/sollie.ts";

const levels = ["gentle", "cheeky", "savage"] as const;

test("roast lines never hard-code the rival's name", () => {
  for (const lv of levels) for (const l of [...SOLLIE_LINES[lv].right, ...SOLLIE_LINES[lv].wrong]) {
    assert.ok(!/Nathalie|Dario/.test(l), l);
  }
});

test("no topic lines outside their world, and {rival} is filled", () => {
  for (const lv of levels) for (const right of [true, false]) for (let i = 0; i < 400; i++) {
    const l = sollieLine(lv, right, `q${i}`, { world: "crypto-basics", rival: "Dario" });
    assert.deepEqual(topicsOf(l), [], l);
    assert.ok(!l.includes("{rival}"), l);
  }
});

test("wrong answers don't claim to be close", () => {
  for (const lv of levels) for (const l of SOLLIE_LINES[lv].wrong) {
    assert.ok(!/^(close|almost|nearly)([.!,-]| call| there)|closer than/i.test(l), l);
  }
});
