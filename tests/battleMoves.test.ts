// Battle moves (lib/battleMoves.ts): every superpower has a real effect, used once a match.
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { readContent } from "../src/lib/campaign/readContent.ts";
import { ARENA, points } from "../src/lib/arena.ts";
import { MOVES, DMG_CAP, activate, blockedReason, clockMs, clueFor, instantHeal, resolve, wrongToRemove, type Active, type SideIn } from "../src/lib/battleMoves.ts";
import { PLAYERS } from "../src/content/players.ts";
import { POWERS } from "../src/content/powers.ts";
import type { ChoiceStep } from "../src/lib/lesson/types.ts";

const LIM = ARENA.secondsPerQuestion * 1000;
const side = (o: Partial<SideIn> & { right: boolean; ms?: number }): SideIn => ({
  answer: { right: o.right, ms: o.ms ?? 2000 }, limitMs: o.limitMs ?? LIM, coin: o.coin ?? 1, active: o.active ?? null, hp: o.hp ?? 2500, max: o.max ?? 2500,
});
const act = (id: string) => activate(MOVES[id])!;
const q: ChoiceStep = { kind: "choice", id: "q1", phase: "check" as ChoiceStep["phase"], prompt: "Which keeps your coins safest?", choices: [{ id: "a", label: "A hardware wallet" }, { id: "b", label: "A screenshot of the seed" }, { id: "c", label: "An email to a friend" }], answer: "a", explain: "Keys kept offline can't be reached by online attackers. Anything you send or save online can leak." };

test("every power has a move with a short plain line; Jaylen is the healer; no jargon", () => {
  for (const c of PLAYERS) if (POWERS[c.id]) assert.ok(MOVES[c.id], `${c.id} has a move`);
  assert.equal(MOVES.alex, undefined);
  assert.deepEqual(Object.entries(MOVES).filter(([, m]) => m.healer).map(([id]) => id), ["jaylen"]);
  for (const [id, m] of Object.entries(MOVES)) {
    assert.ok(m.short.split(/\s+/).length <= 7, `${id}: "${m.short}" is short`);
    assert.doesNotMatch(m.short, /stop-loss|momentum|multiplier/i);
  }
  assert.equal(MOVES.sofia.short, "Right x2 · Wrong hurts x1.5");
  assert.equal(MOVES.jaylen.short, "Heal 30%");
});

test("heals: Jaylen 30% of max, Kofi 25% of lost, never above max", () => {
  assert.equal(instantHeal(MOVES.jaylen, { hp: 1000, max: 2500 }), 750);
  assert.equal(instantHeal(MOVES.jaylen, { hp: 2400, max: 2500 }), 100, "capped at max");
  assert.equal(instantHeal(MOVES.kofi, { hp: 1500, max: 2500 }), 250);
  assert.equal(blockedReason(MOVES.jaylen, { hp: 2500, max: 2500 }, { hp: 2500, max: 2500 }, q), "HP is full");
  // Leila's heal on a right answer stops at max.
  const r = resolve(side({ right: true, hp: 2450, active: act("leila") }), side({ right: false }));
  assert.equal(r.healMe, 50);
});

test("boosts apply, then expire on time", () => {
  const base = points(true, 2000);
  // Jun: 2 questions at x1.25, then gone.
  let a: Active | null = act("jun");
  for (let k = 0; k < 2; k++) {
    const r = resolve(side({ right: true, active: a }), side({ right: false }));
    assert.equal(r.toThem, Math.round(base * 1.25));
    a = r.meAfter;
  }
  assert.equal(a, null);
  // Mateo: lasts until the next right answer, not a set number of questions.
  const wrong = resolve(side({ right: false, active: act("mateo") }), side({ right: false }));
  assert.ok(wrong.meAfter, "still waiting after a miss");
  const right = resolve(side({ right: true, active: wrong.meAfter }), side({ right: false }));
  assert.equal(right.toThem, Math.round(base * 1.5));
  assert.equal(right.meAfter, null);
  // Valentina: x2 only within 3 s.
  assert.equal(resolve(side({ right: true, ms: 2500, active: act("valentina") }), side({ right: false })).toThem, Math.round(points(true, 2500) * 2));
  assert.equal(resolve(side({ right: true, ms: 4000, active: act("valentina") }), side({ right: false })).toThem, points(true, 4000));
});

test("coin strength x move boost is capped at x2.5", () => {
  const r = resolve(side({ right: true, coin: 1.3, active: act("sofia") }), side({ right: false }));
  assert.equal(r.toThem, Math.round(points(true, 2000) * DMG_CAP));
});

test("shields: Tane blocks one hit, Noah halves one, Aiko halves 2 misses, Sofia's wrong hurts x1.5", () => {
  const foeHit = points(true, 2000);
  const t = resolve(side({ right: true, active: act("tane") }), side({ right: true }));
  assert.equal(t.toYou, 0);
  assert.equal(t.meAfter, null);
  assert.ok(t.notes.some((n) => n.text === "Hit blocked!"));
  // Not used up while no hit lands.
  assert.ok(resolve(side({ right: true, active: act("tane") }), side({ right: false })).meAfter);
  assert.equal(resolve(side({ right: true, active: act("noah") }), side({ right: true })).toYou, Math.round(foeHit * 0.5));
  let a: Active | null = act("aiko");
  for (let k = 0; k < 2; k++) {
    const r = resolve(side({ right: false, active: a }), side({ right: false }));
    assert.equal(r.toYou, Math.round(ARENA.missHit * 0.5));
    a = r.meAfter;
  }
  assert.equal(a, null);
  assert.equal(resolve(side({ right: false, active: act("sofia") }), side({ right: false })).toYou, Math.round(ARENA.missHit * 1.5));
});

test("clocks: +5 sec for Amara and Mei, -3 sec from Diego; a slower right answer still scores on the longer clock", () => {
  assert.equal(clockMs(act("amara"), null), 15000);
  assert.equal(clockMs(null, act("diego")), 7000);
  assert.ok(points(true, 12000, clockMs(act("amara"), null)) > 0);
  let a: Active | null = act("mei");
  a = resolve(side({ right: true, active: a }), side({ right: false })).meAfter;
  assert.ok(a);
  a = resolve(side({ right: true, active: a }), side({ right: false })).meAfter;
  assert.equal(a, null);
});

test("conditions: Rico only when behind, Leila only under half HP, Finn needs 3+ answers", () => {
  const full = { hp: 2500, max: 2500 };
  assert.equal(blockedReason(MOVES.rico, full, { hp: 2000, max: 2500 }, q), "Only when behind");
  assert.equal(blockedReason(MOVES.rico, { hp: 1000, max: 2500 }, full, q), "");
  assert.equal(blockedReason(MOVES.leila, { hp: 1300, max: 2500 }, full, q), "Only under half HP");
  assert.equal(blockedReason(MOVES.finn, full, full, { ...q, choices: q.choices.slice(0, 2) }), "Needs 3+ answers");
  const gone = wrongToRemove(q);
  assert.ok(gone && gone !== q.answer);
});

test("Deep Dive never names an answer option, on any question in the campaign", async () => {
  const r = await readContent(join(import.meta.dirname, "..", "content", "campaign"));
  if (!r.ok) assert.fail(r.errors.join("\n"));
  let given = 0;
  for (const m of r.value.missions.values())
    for (const s of m.steps) {
      if (s.kind !== "choice") continue;
      const clue = clueFor(s);
      if (!clue) continue;
      given++;
      const text = ` ${clue.toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
      for (const c of s.choices) {
        const core = c.label.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
        assert.ok(!text.includes(` ${core} `), `${m.id} ${s.id}: clue names "${c.label}"`);
      }
      assert.doesNotMatch(clue, /\d/);
    }
  assert.ok(given > 20, `clues exist for a fair share of questions (${given})`);
  assert.equal(clueFor({ ...q, data: { fetchedAt: "", endpoint: "/x" } as ChoiceStep["data"] }), null, "no clue on live questions");
});

test("Dario's boost only lands on chart questions; Nathalie adds 3 seconds for 3 turns", () => {
  const dario = activate(MOVES.dario)!;
  const side = (chart: boolean): SideIn => ({ answer: { right: true, ms: 2000 }, limitMs: 10000, coin: 1, active: dario, hp: 2500, max: 2500, chart });
  const foe: SideIn = { answer: { right: false, ms: 9000 }, limitMs: 10000, coin: 1, active: null, hp: 2500, max: 2500 };
  const plain = resolve(side(false), foe).toThem;
  const chart = resolve(side(true), foe).toThem;
  assert.equal(chart, Math.round(plain * 1.25));
  assert.equal(activate(MOVES.dario)!.turnsLeft, 4);
  const nat = activate(MOVES.nathalie)!;
  assert.equal(clockMs(nat, null), clockMs(null, null) + 3000);
  assert.equal(nat.turnsLeft, 3);
});
