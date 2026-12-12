import { test } from "node:test";
import assert from "node:assert/strict";
import { charactersIn, moodFor } from "../src/content/cast.ts";

test("a mentor named in the text pops in, with the mood the sentence suggests", () => {
  const t = "Ellie's eyes light up: Ethereum can sell **art**.";
  assert.equal(moodFor(t, "Ellie"), "cheer");
  const [c] = charactersIn(t);
  assert.equal(c.name, "Ellie");
  assert.equal(c.art, "flat.ellie.cheer");
});

test("Ellie's buyer is the buyer, not Ellie; the speaking mentor is skipped", () => {
  assert.deepEqual(charactersIn("Today Ellie's buyer offers crypto.").map((c) => c.key), ["buyer"]);
  assert.deepEqual(charactersIn("Ellie smiles at Lea.", "Ellie").map((c) => c.key), ["lea"]);
});

test("at most two, in reading order", () => {
  assert.deepEqual(charactersIn("Lea waves at Bernie and Kemi.").map((c) => c.name), ["Lea", "Bernie"]);
});
