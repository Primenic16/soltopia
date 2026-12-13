import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAYERS, STARTERS, TIER_PRICE, charKey, charOf, charPrice, milestoneMet, ownsChar, playerChar } from "../src/content/players.ts";

test("roster: 19 characters, unique ids, two free starters (Sam female, Alex male)", () => {
  assert.equal(PLAYERS.length, 19);
  assert.equal(new Set(PLAYERS.map((c) => c.id)).size, 19);
  assert.deepEqual(STARTERS.map((c) => [c.id, c.base]).sort(), [["alex", "male"], ["sam", "female"]]);
});

test("prices follow PLAYER_PERKS tiers: 5 at 500, 5 at 1200, 7 at 2500 (Sofia moved to tier 3)", () => {
  assert.deepEqual(TIER_PRICE, { 0: 0, 1: 500, 2: 1200, 3: 2500 });
  const by = (n: number) => PLAYERS.filter((c) => charPrice(c) === n).map((c) => c.id).sort();
  assert.deepEqual(by(500), ["diego", "finn", "hana", "leila", "mateo"]);
  assert.deepEqual(by(1200), ["aiko", "kofi", "mei", "noah", "priya"]);
  assert.deepEqual(by(2500), ["amara", "jaylen", "jun", "rico", "sofia", "tane", "valentina"]);
});

test("ownership: starters free, bought ones by ledger key, milestones unlock Finn, Kofi and Rico", () => {
  const finn = playerChar("finn")!, kofi = playerChar("kofi")!, rico = playerChar("rico")!, sam = playerChar("sam")!;
  assert.equal(ownsChar([], sam, null), true);
  assert.equal(ownsChar([], finn, null), false);
  assert.equal(ownsChar([charKey("finn")], finn, null), true);
  assert.equal(ownsChar([], finn, { worldsDone: [1], rivalWins: 0 }), true);
  assert.equal(ownsChar([], kofi, { worldsDone: [1, 2, 3], rivalWins: 0 }), false);
  assert.equal(ownsChar([], kofi, { worldsDone: [4], rivalWins: 0 }), true);
  assert.equal(milestoneMet(rico.milestone, { worldsDone: [], rivalWins: 9 }), false);
  assert.equal(ownsChar([], rico, { worldsDone: [], rivalWins: 10 }), true);
});

test("charOf: saved character, else the starter that matches the base", () => {
  assert.equal(charOf({ base: "female", character: "jun" }).id, "jun");
  assert.equal(charOf({ base: "female" }).id, "sam");
  assert.equal(charOf({ base: "male", character: "nobody" }).id, "alex");
});
