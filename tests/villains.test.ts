// Rug Mountain villain question sets (docs/STORY.md on ui-style-system): content/villains/<id>.json.
// Each set is 12 to 15 plain choice questions with 3 answers, the same shape as lesson questions, so the
// arena can serve them like mentor fights (answers are reordered at run time, so no positional wording).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const dir = join(import.meta.dirname, "..", "content", "villains");
// Satoshi was removed (owner 2026-12-13); his set is archived in content/villains/archive/. The Masked Council uses the Syndicate's set.
const VILLAINS = ["nocoin", "vault-ghost", "rug-rascal", "stable-wizard", "yield-baron", "exchange-king", "syndicate"];
const POSITIONAL = /\b(all|none|both|neither) of (the )?(above|below)\b|\boption [a-d]\b|\bthe (first|second|third|last) (one|option|answer|choice)\b/i;

type Q = { kind: string; id: string; phase: string; prompt: string; choices: { id: string; label: string }[]; answer: string; explain: string };

test("every villain has a valid question set", () => {
  assert.deepEqual(readdirSync(dir).filter((f) => f.endsWith(".json")).sort(), VILLAINS.map((v) => `${v}.json`).sort());
  const seen = new Set<string>();
  for (const v of VILLAINS) {
    const set = JSON.parse(readFileSync(join(dir, `${v}.json`), "utf8")) as { id: string; questions: Q[] };
    assert.equal(set.id, v);
    assert.ok(set.questions.length >= 12 && set.questions.length <= 15, `${v}: ${set.questions.length} questions`);
    for (const q of set.questions) {
      const at = `${v} ${q.id}`;
      assert.ok(!seen.has(q.id), `${at}: duplicate id`);
      seen.add(q.id);
      assert.equal(q.kind, "choice", at);
      assert.equal(q.choices.length, 3, at);
      assert.equal(new Set(q.choices.map((c) => c.id)).size, 3, `${at}: duplicate choice id`);
      assert.ok(q.choices.some((c) => c.id === q.answer), `${at}: answer not among choices`);
      assert.ok(q.prompt.length <= 220, `${at}: prompt too long for the arena`);
      assert.ok(q.explain.length > 20, `${at}: needs an explanation`);
      for (const t of [q.prompt, ...q.choices.map((c) => c.label)]) assert.ok(!POSITIONAL.test(t), `${at}: positional wording "${t}"`);
    }
  }
});

test("every villain pose listed as ready has its file in public/, 960x1440 (2:3, as QC passed it)", async () => {
  const { VILLAIN_ART_READY, villainArt } = await import("../src/content/villains.ts");
  const { existsSync, readFileSync } = await import("node:fs");
  for (const [id, poses] of Object.entries(VILLAIN_ART_READY))
    for (const pose of poses ?? []) {
      const f = join("public", villainArt(id as never, pose));
      assert.ok(existsSync(f), `${f} exists`);
      // WebP VP8X header: canvas width-1 and height-1 as 24-bit little-endian at bytes 24 and 27.
      const b = readFileSync(f);
      assert.equal(b.toString("ascii", 12, 16), "VP8X", `${f} is an extended WebP (has alpha)`);
      const w = 1 + b.readUIntLE(24, 3), h = 1 + b.readUIntLE(27, 3);
      assert.deepEqual([w, h], [960, 1440], f);
    }
});
