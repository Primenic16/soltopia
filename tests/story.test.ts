// Story dialogue (src/content/story.ts, docs/STORY.md): every villain and mentor has their lines, mentor wins end
// with the send-off, and no dialogue names a real person (real names only on True Story cards).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CASE_NOTEBOOK, MENTOR_STORY, VILLAIN_LINES, ARNOLD_TRAIL, OPENING, SOLLIE_CASE } from "../src/content/story.ts";
import { VILLAINS, MENTOR_SENDOFF } from "../src/content/villains.ts";
import { MENTORS } from "../src/content/mentors.ts";

const REAL = /\b(Ignatova|Bankman|SBF|Do Kwon|Mashinsky|Vinnik|Bilyuchenko|Verner|Nakamoto|Lazarus|TraderTraitor|North Korea|OneCoin|Mt\.? Gox|FTX|Celsius|Terra|Bybit|Squid)\b/;

test("every villain has fight lines and a notebook page", () => {
  for (const v of VILLAINS) {
    assert.ok(VILLAIN_LINES[v.id], v.id);
    assert.ok(CASE_NOTEBOOK.pages[v.id], v.id);
  }
});

test("every mentor has story lines; a win ends with the send-off", () => {
  for (const world of Object.keys(MENTORS)) {
    const m = MENTOR_STORY[world];
    assert.ok(m, world);
    assert.ok(m.fightWin.endsWith(MENTOR_SENDOFF), world);
    assert.equal(m.talkAfter.length, 3, world);
    assert.ok(ARNOLD_TRAIL[world], world);
  }
});

test("no dialogue names a real person or case", () => {
  const lines = [
    ...OPENING.captions, ...OPENING.sollie, ...OPENING.you, CASE_NOTEBOOK.cover, CASE_NOTEBOOK.empty, CASE_NOTEBOOK.summitHint,
    ...Object.values(SOLLIE_CASE), ...Object.values(ARNOLD_TRAIL),
    ...Object.values(VILLAIN_LINES).flatMap((l) => Object.values(l)),
    ...Object.values(CASE_NOTEBOOK.pages).flatMap((p) => Object.values(p)),
    ...Object.values(MENTOR_STORY).flatMap((m) => [m.fightIntro, m.fightWin, m.fightLose, m.after, ...m.talkAfter.map((t) => t.line)]),
  ];
  const src = ["mentors.ts", "stages.ts", "arnold.ts", "rivalFlirt.ts", "onboarding.ts", "sollie.ts"].map((f) => readFileSync(join(import.meta.dirname, "..", "src", "content", f), "utf8"));
  for (const l of lines) assert.ok(!REAL.test(l), l);
  for (const s of src) for (const m of s.matchAll(/(?:line|lines|world|lesson|liveIntro|liveLoaded|rival|intro|trip|verdict): [^\n]+/g)) assert.ok(!REAL.test(m[0]), m[0]);
});
