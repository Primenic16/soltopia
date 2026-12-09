// Sollie's roast pools and the 18+ savage lock. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import * as R from "../src/content/roasts.ts";
import { effectiveRoast, emptyProgression, migrate } from "../src/lib/progression.ts";

const pools = { GENTLE_WRONG: R.GENTLE_WRONG, GENTLE_RIGHT: R.GENTLE_RIGHT, CHEEKY_WRONG: R.CHEEKY_WRONG, CHEEKY_RIGHT: R.CHEEKY_RIGHT, SAVAGE_WRONG: R.SAVAGE_WRONG, SAVAGE_RIGHT: R.SAVAGE_RIGHT };
const all = Object.values(pools).flat();

test("Sollie has hundreds of roast lines", () => {
  assert.ok(all.length >= 300, `only ${all.length} lines`);
  assert.ok(R.SAVAGE_WRONG.length >= 100);
});

test("no duplicate roast lines", () => {
  const seen = new Set<string>();
  for (const l of all) {
    assert.ok(!seen.has(l), `duplicate: ${l}`);
    seen.add(l);
  }
});

test("no roast line gives a trade call or a price prediction", () => {
  for (const l of all) assert.doesNotMatch(l, /\b(buy|sell|go long|go short|to the moon|pump it|100x|financial advice|price target)\b/i, l);
});

test("savage roasts only for players who said they are 18+", () => {
  assert.equal(effectiveRoast({ roast: "savage", adult: true }), "savage");
  assert.equal(effectiveRoast({ roast: "savage", adult: false }), "cheeky");
  assert.equal(effectiveRoast({ roast: "savage", adult: null }), "cheeky");
  assert.equal(effectiveRoast({ roast: "gentle", adult: false }), "gentle");
});

test("old saves without an age migrate to adult = null", () => {
  const old = emptyProgression() as unknown as { profile: Record<string, unknown> };
  delete old.profile.adult;
  assert.equal(migrate(old).profile.adult, null);
});

const MILD = /\b(damn|hell|crap|bloody)\b/i;
const STRONG = /(fuck|shit|bitch|\bass\b|asshole|bastard|\bdick|cunt|piss|wank|twat|bollocks|prick)/i;

test("Gentle and Cheeky are clean; Savage swears mildly at most", () => {
  for (const l of [...R.GENTLE_WRONG, ...R.GENTLE_RIGHT, ...R.CHEEKY_WRONG, ...R.CHEEKY_RIGHT]) assert.doesNotMatch(l, MILD, l);
  for (const l of all) assert.doesNotMatch(l, STRONG, l);
  assert.ok(R.SAVAGE_WRONG.some((l) => MILD.test(l)), "Savage should have some mild swearing");
});
