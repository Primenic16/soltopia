// Save format v3: upgrades, daily goal XP, Daily Rival rewards. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMissionResult, applyRivalResult, emptyProgression, migrate, rivalTally, xpToday, PROGRESSION_VERSION, REWARDS } from "../src/lib/progression.ts";

test("a v2 save upgrades to v3 without losing anything", () => {
  const v2 = {
    version: 2,
    xp: 140,
    streak: 3,
    lastDay: "2026-12-08",
    missions: { "mf-01-supply-demand": { stars: 2, conquered: true, completions: 2, firstCompletedAt: "x", lastCompletedAt: "y" } },
    ledger: { firstClear: ["mf-01-supply-demand"], starsPaid: { "mf-01-supply-demand": 2 }, fragments: ["mf-01-supply-demand"], conquerPaid: ["mf-01-supply-demand"] },
    profile: { name: "Ana", goal: "charts", level: "new", roast: "savage", onboarded: true },
  };
  const s = migrate(v2);
  assert.equal(s.version, PROGRESSION_VERSION);
  assert.equal(s.xp, 140);
  assert.equal(s.streak, 3);
  assert.equal(s.missions["mf-01-supply-demand"].stars, 2);
  // The Lost Atlas was dropped: an old save with fragments still loads, and the field is gone.
  assert.equal("fragments" in s.ledger, false);
  assert.deepEqual(s.ledger.firstClear, ["mf-01-supply-demand"]);
  assert.equal(s.profile.name, "Ana");
  assert.equal(s.profile.roast, "savage");
  assert.equal(s.profile.onboarded, true);
  assert.equal(s.profile.dailyGoal, "regular", "new field gets a default");
  assert.deepEqual(s.rival, {});
  assert.equal(s.wallet, null);
  // replaying an already-cleared mission after the upgrade still can't double-pay
  const r = applyMissionResult(s, { missionId: "mf-01-supply-demand", stars: 2, conquered: true }, new Date(), "2026-12-09");
  assert.equal(r.award.xp, REWARDS.replayXp);
});

test("future or broken saves don't crash; they start fresh", () => {
  assert.deepEqual(migrate({ version: 99 }), emptyProgression());
  assert.deepEqual(migrate(null), emptyProgression());
  assert.deepEqual(migrate([1, 2]), emptyProgression());
});

test("daily goal XP counts today only", () => {
  let s = applyMissionResult(emptyProgression(), { missionId: "m1", stars: 1, conquered: false }, new Date(), "2026-12-09").state;
  assert.equal(xpToday(s, "2026-12-09"), REWARDS.firstClearXp + REWARDS.perStarXp);
  assert.equal(xpToday(s, "2026-12-10"), 0);
  s = applyMissionResult(s, { missionId: "m1", stars: 1, conquered: false }, new Date(), "2026-12-10").state;
  assert.equal(xpToday(s, "2026-12-10"), REWARDS.replayXp, "a new day starts from zero");
});

test("Daily Rival: first run of a day counts and pays once; later runs are practice", () => {
  const t = new Date();
  let { state, award } = applyRivalResult(emptyProgression(), "2026-12-09", "2026-12-09", 4, 5, 3, t);
  assert.equal(award.counted, true);
  assert.equal(award.outcome, "win");
  assert.equal(award.xp, REWARDS.rivalPlayXp + REWARDS.rivalWinXp);
  assert.equal(state.streak, 1, "playing the rival keeps the streak alive");
  const again = applyRivalResult(state, "2026-12-09", "2026-12-09", 5, 5, 3, t);
  assert.equal(again.award.counted, false);
  assert.equal(again.award.xp, 0);
  assert.equal(again.state.rival["2026-12-09"].score, 4, "the official score is the first run");
  state = applyRivalResult(state, "2026-12-10", "2026-12-10", 2, 5, 3, t).state;
  state = applyRivalResult(state, "2026-12-11", "2026-12-11", 3, 5, 3, t).state;
  assert.deepEqual(rivalTally(state), { played: 3, wins: 1, losses: 1, draws: 1 });
  assert.equal(state.streak, 3);
});
