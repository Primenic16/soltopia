import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeSave, encodeSave } from "../src/lib/saveCode.ts";
import { applyMissionResult, emptyProgression } from "../src/lib/progression.ts";

const played = () => {
  const s = applyMissionResult(emptyProgression(), { missionId: "mf-01-supply-demand", stars: 3, conquered: true }, new Date(), "2026-12-09").state;
  return { ...s, profile: { ...s.profile, name: "Zoë 🦤", onboarded: true } };
};

test("backup code round-trips the whole save (unicode names too)", () => {
  const s = played();
  const r = decodeSave(encodeSave(s));
  assert.ok(r.ok);
  assert.deepEqual(r.state, s);
});

test("whitespace from copy-paste is ignored", () => {
  const code = encodeSave(played());
  const r = decodeSave(`  ${code.slice(0, 20)}\n${code.slice(20)}  `);
  assert.ok(r.ok);
});

test("typos, truncation, junk and empty saves are rejected", () => {
  const code = encodeSave(played());
  const bad = (c: string) => {
    const r = decodeSave(c);
    assert.equal(r.ok, false);
    return r.ok ? "" : r.reason;
  };
  assert.match(bad(code.slice(0, -10) + code.slice(-9)), /typo|incomplete/);
  const i = code.indexOf(".") + 5;
  assert.match(bad(code.slice(0, i) + (code[i] === "A" ? "B" : "A") + code.slice(i + 1)), /typo|incomplete/);
  assert.match(bad("hello"), /isn't a Soltopia/);
  assert.match(bad(encodeSave(emptyProgression())), /no progress/);
});
