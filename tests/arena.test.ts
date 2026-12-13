import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyTopia, readTopia } from "../src/lib/topia.ts";
import { ARENA, ARENA_MENTORS, applyMentorFight, botAnswer, equipGear, gearBoostPct, outcomeOf, points, readArena, seeded } from "../src/lib/arena.ts";
import { applyMissionResult, migrate } from "../src/lib/progression.ts";

const now = new Date("2026-12-13T10:00:00Z");

test("points: faster right answers score more; wrong or late scores 0; right never below the floor", () => {
  assert.equal(points(true, 0), ARENA.maxPoints);
  assert.ok(points(true, 2000) > points(true, 6000));
  assert.equal(points(true, 9990), ARENA.minPoints);
  assert.equal(points(false, 500), 0);
  assert.equal(points(true, 10000), 0);
  assert.equal(outcomeOf(5, 3), "win");
  assert.equal(outcomeOf(3, 3), "draw");
});

test("mentor bots: later mentors are sharper and quicker; answers stay inside the 10 s", () => {
  for (let i = 1; i < ARENA_MENTORS.length; i++) {
    assert.ok(ARENA_MENTORS[i].bot.accuracy > ARENA_MENTORS[i - 1].bot.accuracy);
    assert.ok(ARENA_MENTORS[i].bot.slowS <= ARENA_MENTORS[i - 1].bot.slowS);
  }
  const rand = seeded("t");
  for (let k = 0; k < 200; k++) {
    const a = botAnswer(ARENA_MENTORS[0].bot, rand);
    assert.ok(a.ms > 0 && a.ms < ARENA.secondsPerQuestion * 1000);
  }
});

test("first win pays $TOPIA plus gear (worn at once); rematch wins pay less, 3 a day; losses pay nothing", () => {
  const w = "crypto-basics";
  const lost = applyMentorFight(emptyTopia(), w, "loss", "2026-12-13", now);
  assert.equal(lost.award.topia, 0);
  assert.equal(readArena(lost.state).losses, 1);
  const first = applyMentorFight(lost.state, w, "win", "2026-12-13", now);
  assert.equal(first.award.topia, ARENA.firstWin);
  assert.equal(first.award.gear?.id, "gear:crypto-basics");
  assert.ok(first.state.owned.includes("gear:crypto-basics"));
  assert.equal(readArena(first.state).gear, "gear:crypto-basics");
  let t = first.state;
  for (let k = 0; k < ARENA.rematchPaidPerDay; k++) {
    const r = applyMentorFight(t, w, "win", "2026-12-13", new Date(now.getTime() + k + 1));
    assert.equal(r.award.topia, ARENA.rematchWin);
    t = r.state;
  }
  const capped = applyMentorFight(t, w, "win", "2026-12-13", new Date(now.getTime() + 99));
  assert.equal(capped.award.topia, 0);
  assert.ok(capped.award.capped);
  assert.equal(applyMentorFight(capped.state, w, "win", "2026-12-14", new Date(now.getTime() + 999)).award.topia, ARENA.rematchWin);
  assert.equal(capped.state.balance, ARENA.firstWin + ARENA.rematchPaidPerDay * ARENA.rematchWin);
  // The record survives a save round-trip.
  assert.equal(readArena(readTopia(JSON.parse(JSON.stringify(capped.state)))).wins, 5);
});

test("gear: only owned gear can be worn; the worn gear boosts first-clear mission $TOPIA", () => {
  assert.equal(gearBoostPct(equipGear(emptyTopia(), "gear:solana-onchain")), 0);
  const won = applyMentorFight(emptyTopia(), "crypto-basics", "win", "2026-12-13", now).state;
  assert.equal(gearBoostPct(won), 5);
  assert.equal(gearBoostPct(equipGear(won, null)), 0);
  const base = migrate({});
  const result = { missionId: "cb-01-money", stars: 3 as const, conquered: false, correct: 6, total: 6 };
  const plain = applyMissionResult(base, result, now, "2026-12-13").award.topia.topia;
  const boosted = applyMissionResult({ ...base, topia: won }, result, now, "2026-12-13").award.topia;
  assert.ok(boosted.lines?.some((l) => l.label.startsWith("Gear boost")));
  assert.ok(boosted.topia > plain);
});
