// The code-made music (lib/music.ts): every track is a clean 4-bar loop with valid notes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { TRACKS, freq, steps } from "../src/lib/music.ts";

test("notes convert to the right pitch", () => {
  assert.equal(Math.round(freq("A4")), 440);
  assert.equal(Math.round(freq("C4")), 262);
  assert.equal(Math.round(freq("A#0")), 29);
});

test("each track: 4 bars of 8 steps in every part, valid notes, one pad chord a bar", () => {
  for (const [id, t] of Object.entries(TRACKS)) {
    for (const part of [t.lead, t.bass]) {
      const s = steps(part);
      assert.equal(s.length, 32, `${id}: 32 steps`);
      for (const n of s) if (n !== ".") assert.ok(Number.isFinite(freq(n)), `${id}: ${n}`);
    }
    for (const d of [t.kick, t.snare, t.hat]) assert.match(steps(d).join(""), /^[x.]{32}$/, id);
    if (t.pad) assert.equal(t.pad.length, 4, id);
    assert.ok(t.bpm >= 80 && t.bpm <= 170, id);
  }
});
