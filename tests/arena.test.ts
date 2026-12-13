import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyTopia, readTopia } from "../src/lib/topia.ts";
import { ARENA, ARENA_MENTORS, applyMentorFight, botAnswer, toggleGear, gearBoostPct, exchange, hpLeft, GEAR_SLOTS, outcomeOf, points, readArena, seeded } from "../src/lib/arena.ts";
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
  assert.deepEqual(readArena(first.state).gear, ["gear:crypto-basics"]);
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

test("gear: only owned gear can be worn, 2 at most; each boosts only its own world's lessons", () => {
  assert.equal(gearBoostPct(toggleGear(emptyTopia(), "gear:solana-onchain"), "solana-onchain"), 0);
  let t = emptyTopia();
  for (const w of ["crypto-basics", "wallets-safety", "market-fundamentals"]) t = applyMentorFight(t, w, "win", "2026-12-13", now).state;
  assert.deepEqual(readArena(t).gear, ["gear:crypto-basics", "gear:wallets-safety"]);
  assert.equal(gearBoostPct(t, "crypto-basics"), 10);
  assert.equal(gearBoostPct(t, "market-fundamentals"), 0);
  t = toggleGear(t, "gear:market-fundamentals");
  assert.equal(readArena(t).gear.length, GEAR_SLOTS);
  assert.ok(!readArena(t).gear.includes("gear:crypto-basics"));
  assert.equal(gearBoostPct(toggleGear(t, "gear:market-fundamentals"), "market-fundamentals"), 0);
  // An old save with one gear id as a string still reads.
  assert.deepEqual(readArena({ ...t, arena: { wins: 1, losses: 0, draws: 0, gear: "gear:crypto-basics" as unknown as string[] } }).gear, ["gear:crypto-basics"]);

  const won = applyMentorFight(emptyTopia(), "crypto-basics", "win", "2026-12-13", now).state;
  const base = migrate({});
  const result = { missionId: "cb-01-money", world: "crypto-basics", stars: 3 as const, conquered: false, correct: 6, total: 6 };
  const plain = applyMissionResult(base, result, now, "2026-12-13").award.topia.topia;
  const boosted = applyMissionResult({ ...base, topia: won }, result, now, "2026-12-13").award.topia;
  assert.ok(boosted.lines?.some((l) => l.label === "Gear boost (+10%)"));
  assert.ok(boosted.topia > plain);
  const elsewhere = applyMissionResult({ ...base, topia: won }, { ...result, missionId: "ws-01-wallets", world: "wallets-safety" }, now, "2026-12-13").award.topia;
  assert.ok(!elsewhere.lines?.some((l) => l.label.startsWith("Gear boost")));
});

test("battle: a right answer hits for its points; a miss lets the opponent land at least the miss hit", () => {
  assert.deepEqual(exchange(true, 1000, false, 5000), { toThem: points(true, 1000), toYou: 0 });
  assert.deepEqual(exchange(false, 1000, false, 5000), { toThem: 0, toYou: ARENA.missHit });
  assert.deepEqual(exchange(false, 10000, true, 2000), { toThem: 0, toYou: points(true, 2000) });
  assert.equal(hpLeft(ARENA.hp + 500), 0);
  assert.equal(hpLeft(100), ARENA.hp - 100);
});

test("mentor battle pose follows the battle state", async () => {
  const { battlePose, ARENA } = await import("../src/lib/arena.ts");
  const base = { reveal: false, botDone: false, toThem: 0, toYou: 0, foeHp: ARENA.hp, myHp: ARENA.hp };
  assert.equal(battlePose(base), "think");
  assert.equal(battlePose({ ...base, botDone: true }), "idle");
  const r = { ...base, reveal: true, botDone: true };
  assert.equal(battlePose(r), "idle");
  assert.equal(battlePose({ ...r, toThem: 600 }), "hit");
  assert.equal(battlePose({ ...r, toYou: 600 }), "cheer");
  assert.equal(battlePose({ ...r, toThem: 300, toYou: 700 }), "cheer");
  assert.equal(battlePose({ ...r, toThem: 700, toYou: 300 }), "hit");
  assert.equal(battlePose({ ...r, toThem: 600, foeHp: 0 }), "ko");
  assert.equal(battlePose({ ...r, toYou: 600, myHp: 0 }), "win");
});

test("mentor poses: none shows until QC'd, and each QC'd pose has its file at full.webp's height and feet line", async () => {
  const { MENTOR_POSES_READY, poseArt } = await import("../src/lib/arena.ts");
  const { existsSync } = await import("node:fs");
  const { execFileSync } = await import("node:child_process");
  // [height, empty rows under the feet]. Poses may be wider than full.webp (the stage pins them bottom-centre), never taller or shorter.
  const measure = (f: string) =>
    execFileSync("/usr/bin/python3", ["-c", "import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert('RGBA');b=im.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox();print(im.size[1],im.size[1]-b[3])", f])
      .toString().trim().split(" ").map(Number);
  for (const [m, poses] of Object.entries(MENTOR_POSES_READY)) {
    for (const p of poses) {
      const f = `public${poseArt(m, p)}`;
      assert.ok(existsSync(f), f);
      const [h, gap] = measure(f), [fh, fgap] = measure(`public/art/flat/mentors/${m}/full.webp`);
      assert.equal(h, fh, `${f} must be ${fh} px tall like full.webp`);
      assert.ok(Math.abs(gap - fgap) <= 4, `${f}: feet ${gap} px above the bottom, full.webp ${fgap}`);
    }
  }
  assert.equal(poseArt("ellie", "hit"), "/art/flat/mentors/ellie/battle/hit.webp");
  // All 30 reaction poses passed QC: every mentor has all five.
  for (const poses of Object.values(MENTOR_POSES_READY)) for (const p of ["think", "hit", "cheer", "ko", "win"] as const) assert.ok(poses.includes(p));
  // Ready stance as the idle pose: all 6 passed QC.
  for (const m of Object.keys(MENTOR_POSES_READY)) assert.equal(poseArt(m, "idle"), `/art/flat/mentors/${m}/battle/ready.webp`);
  assert.equal(poseArt("kim", "cheer"), "/art/flat/mentors/kim/battle/cheer.webp");
  assert.equal(poseArt("nobody", "hit"), null);
});

test("arena: no question cap, yet every fight ends (owner: keep asking till HP drains)", async () => {
  const { ARENA, exchange, VILLAIN_HP } = await import("../src/lib/arena.ts");
  // Every exchange hurts someone: a right answer deals at least minPoints, a miss takes at least missHit.
  for (const youRight of [true, false]) for (const themRight of [true, false]) {
    const { toThem, toYou } = exchange(youRight, 9_999, themRight, 9_999);
    assert.ok(toThem + toYou >= Math.min(ARENA.minPoints, ARENA.missHit), `${youRight}/${themRight}`);
  }
  // So the safety cap is far past any real fight: the biggest HP pools both drain well before it.
  const biggest = Math.max(ARENA.hp, ...Object.values(VILLAIN_HP)) + 2000;
  assert.ok(ARENA.maxTurns * Math.min(ARENA.minPoints, ARENA.missHit) >= 2 * biggest);
  assert.ok(ARENA.batch > ARENA.minQuestions);
});
