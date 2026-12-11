import { test } from "node:test";
import assert from "node:assert/strict";
import { canFlirt, doorHint, flirtLevel, rivalFor, rivalReward } from "../src/content/rivalFlirt.ts";

test("rival by gender: female gets Dario, male and other get Nathalie; settings can override", () => {
  assert.equal(rivalFor("female"), "dario");
  assert.equal(rivalFor("male"), "nathalie");
  assert.equal(rivalFor("other"), "nathalie");
  assert.equal(rivalFor(null), "nathalie");
  assert.equal(rivalFor("male", "dario"), "dario");
});

test("a rival only flirts with their own audience", () => {
  assert.ok(canFlirt("dario", "female"));
  assert.ok(!canFlirt("dario", "male"));
  assert.ok(!canFlirt("dario", "other"));
  assert.ok(canFlirt("nathalie", "male"));
  assert.ok(canFlirt("nathalie", "other"));
  assert.ok(!canFlirt("nathalie", "female"));
  assert.ok(!canFlirt("nathalie", null));
});

test("flirt level: story sets the ceiling, streaks earn it, misses cool it, no flirting stops at 1", () => {
  assert.equal(flirtLevel({ storyProgress: 0, streak: 9, missesInARow: 0 }), 0);
  assert.equal(flirtLevel({ storyProgress: 0.5, streak: 0, missesInARow: 0 }), 1);
  assert.equal(flirtLevel({ storyProgress: 1, streak: 6, missesInARow: 0 }), 3);
  assert.equal(flirtLevel({ storyProgress: 1, streak: 6, missesInARow: 1 }), 2);
  assert.equal(flirtLevel({ storyProgress: 1, streak: 9, missesInARow: 0, flirts: false }), 1);
});

test("door hints only from chapter 5; the tip is a placeholder until written", () => {
  assert.equal(doorHint("nathalie", 4, 3), null);
  assert.ok(doorHint("dario", 5, 0)?.line);
  assert.ok(rivalReward.placeholder);
});
