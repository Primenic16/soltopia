import { test } from "node:test";
import assert from "node:assert/strict";
import { ARENA, ARENA_MENTORS, VILLAIN_HP, VILLAIN_REWARD, applyMentorFight, applyVillainFight, villainBot, villainOpen, villainsBeaten } from "../src/lib/arena.ts";
import { emptyTopia, readTopia, type TopiaState } from "../src/lib/topia.ts";
import { LAIR_VILLAINS, VILLAINS, villain, villainOfWorld } from "../src/content/villains.ts";

const now = new Date("2026-12-13T12:00:00Z");
const day = "2026-12-13";
const beatMentor = (t: TopiaState, world: string) => applyMentorFight(t, world, "win", day, now).state;
const beat = (t: TopiaState, id: Parameters<typeof applyVillainFight>[1], d = day) => applyVillainFight(t, id, "win", d, now);

test("each world has one lair villain, opened by that world's mentor and nothing else", () => {
  assert.equal(LAIR_VILLAINS.length, ARENA_MENTORS.length);
  for (const m of ARENA_MENTORS) {
    const v = villainOfWorld(m.world)!;
    assert.ok(v, m.world);
    const fresh = emptyTopia();
    assert.equal(villainOpen(fresh, v.id), false, `${v.id} locked before the mentor`);
    const t = beatMentor(fresh, m.world);
    assert.equal(villainOpen(t, v.id), true, `${v.id} open after the mentor`);
    // Beating one mentor opens no other lair.
    for (const o of LAIR_VILLAINS.filter((x) => x.id !== v.id)) assert.equal(villainOpen(t, o.id), false);
  }
});

test("a locked villain pays nothing and isn't caught", () => {
  const r = beat(emptyTopia(), "nocoin");
  assert.equal(r.award.topia, 0);
  assert.deepEqual(villainsBeaten(r.state), []);
});

test("the Syndicate (fortress gate) after all six lairs, then The Masked Council; Satoshi is gone", () => {
  assert.equal(villain("satoshi"), undefined);
  assert.deepEqual(VILLAINS.map((v) => v.kind).filter((k) => k !== "lair"), ["gate", "boss"]);
  let t = emptyTopia();
  for (const m of ARENA_MENTORS) t = beatMentor(t, m.world);
  assert.equal(villainOpen(t, "syndicate"), false);
  for (const [k, v] of LAIR_VILLAINS.entries()) {
    t = beat(t, v.id, `2026-12-${String(k + 1).padStart(2, "0")}`).state;
    assert.equal(villainOpen(t, "syndicate"), k === LAIR_VILLAINS.length - 1, `after ${v.id}`);
  }
  // The boss stays shut until the gate falls; a win against a shut boss pays nothing.
  assert.equal(villainOpen(t, "mastermind"), false);
  assert.equal(beat(t, "mastermind", "2026-12-19").award.topia, 0);
  const s = beat(t, "syndicate");
  assert.equal(s.award.topia, VILLAIN_REWARD.gate);
  assert.equal(VILLAIN_REWARD.gate, 500);
  assert.equal(villainOpen(s.state, "mastermind"), true);
  const z = beat(s.state, "mastermind", "2026-12-20");
  assert.equal(z.award.firstWin, true);
  assert.equal(z.award.topia, 1000);
  assert.ok(villainsBeaten(z.state).includes("mastermind"));
});

test("the boss is the hardest fight: most HP, sharpest and fastest bot", () => {
  const boss = villain("mastermind")!;
  const others = VILLAINS.filter((v) => v.kind !== "boss");
  assert.ok(others.every((v) => VILLAIN_HP[v.kind] < VILLAIN_HP.boss));
  for (const v of others) {
    assert.ok(villainBot(boss).accuracy > villainBot(v).accuracy, v.id);
    assert.ok(villainBot(boss).fastS < villainBot(v).fastS, v.id);
  }
});

test("first win pays once; rematches pay the capped 20", () => {
  let t = beatMentor(emptyTopia(), "crypto-basics");
  const before = readTopia(t).balance;
  const first = beat(t, "nocoin");
  assert.equal(first.award.topia, VILLAIN_REWARD.lair);
  assert.equal(first.award.firstWin, true);
  assert.equal(readTopia(first.state).balance, before + 250);
  t = first.state;
  // Same day: the mentor's first win used no rematch slot, so 3 paid rematches, then capped.
  const pays: number[] = [];
  for (let k = 0; k < 5; k++) {
    const r = beat(t, "nocoin");
    assert.equal(r.award.firstWin, false);
    pays.push(r.award.topia);
    t = r.state;
  }
  assert.deepEqual(pays, [ARENA.rematchWin, ARENA.rematchWin, ARENA.rematchWin, 0, 0]);
  assert.deepEqual(villainsBeaten(t), ["nocoin"]);
});

test("losses and draws catch nobody", () => {
  const t = beatMentor(emptyTopia(), "crypto-basics");
  for (const o of ["loss", "draw"] as const) {
    const r = applyVillainFight(t, "nocoin", o, day, now);
    assert.equal(r.award.topia, 0);
    assert.deepEqual(villainsBeaten(r.state), []);
  }
});

test("villains are sharper than their world's mentor", () => {
  for (const v of LAIR_VILLAINS) {
    const m = ARENA_MENTORS.find((x) => x.world === v.world)!.bot;
    const b = villainBot(v);
    assert.ok(b.accuracy > m.accuracy && b.slowS < m.slowS, v.id);
  }
  assert.ok(villainBot(villain("syndicate")!).accuracy >= Math.max(...LAIR_VILLAINS.map((v) => villainBot(v).accuracy)));
});

test("every True Story has text and https source links; the Syndicate (gate) has none, the Bybit card is the boss's", () => {
  assert.match(villain("mastermind")!.story!.title, /Bybit/);
  for (const v of VILLAINS) {
    if (v.kind === "gate") {
      assert.equal(v.story, undefined);
      continue;
    }
    assert.ok(v.story && v.story.text.join("").length > 40, v.id);
    assert.ok(v.story.sources.length >= 1, v.id);
    for (const s of v.story.sources) assert.match(s.url, /^https:\/\//);
  }
});

test("True Story texts are word for word from docs/STORY.md (re-copy when the file changes)", async () => {
  const { readFileSync } = await import("node:fs");
  const story = readFileSync(new URL("../docs/STORY.md", import.meta.url), "utf8");
  for (const v of VILLAINS) for (const t of v.story?.text ?? []) assert.ok(story.includes(t), `${v.id}: "${t.slice(0, 60)}…" not in STORY.md`);
});
