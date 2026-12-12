import { test } from "node:test";
import assert from "node:assert/strict";
import { achievementMemo, isEarned, type AchievementDef } from "../src/lib/achievements.ts";
import { applyMissionResult, applyRivalResult, emptyProgression } from "../src/lib/progression.ts";

const def = (condition: AchievementDef["condition"]): AchievementDef => ({ id: "x", title: "t", description: "d", art: "a", condition });
const mastery = { "market-fundamentals": "mf-mastery" };

test("achievements are derived from progress", () => {
  let p = emptyProgression();
  const world = def({ kind: "world-complete", world: "market-fundamentals" });
  const first = def({ kind: "missions-cleared", count: 1 });
  const conquered = def({ kind: "missions-conquered", count: 1 });
  const win = def({ kind: "rival-wins", count: 1 });
  assert.equal(isEarned(first, p, mastery), false);
  p = applyMissionResult(p, { missionId: "mf-01-supply-demand", stars: 2, conquered: false }, new Date(), "2026-12-09").state;
  assert.equal(isEarned(first, p, mastery), true);
  assert.equal(isEarned(conquered, p, mastery), false);
  assert.equal(isEarned(world, p, mastery), false);
  p = applyMissionResult(p, { missionId: "mf-mastery", stars: 3, conquered: true }, new Date(), "2026-12-09").state;
  assert.equal(isEarned(world, p, mastery), true);
  assert.equal(isEarned(conquered, p, mastery), true);
  assert.equal(isEarned(win, p, mastery), false);
  p = applyRivalResult(p, "2026-12-09", "2026-12-09", 5, 5, 3, new Date()).state;
  assert.equal(isEarned(win, p, mastery), true);
  assert.equal(isEarned(def({ kind: "world-complete", world: "unknown" }), p, mastery), false);
});

test("on-chain memo text is stable", () => {
  assert.equal(achievementMemo("market-fundamentals-master"), "soltopia:achievement:v1:market-fundamentals-master");
});

test("First steps can be recorded on devnet, so a judge can earn an on-chain record after one mission", async () => {
  const { ACHIEVEMENTS } = await import("../src/content/achievements.ts");
  const { isEarned, achievementMemo } = await import("../src/lib/achievements.ts");
  const first = ACHIEVEMENTS.find((a) => a.id === "first-mission")!;
  assert.equal(first.onchain, true);
  assert.equal(achievementMemo(first.id), "soltopia:achievement:v1:first-mission");
  const p = applyMissionResult(emptyProgression(), { missionId: "cb-01-money", stars: 3, conquered: false }, new Date("2026-12-12T10:00:00Z"), "2026-12-12").state;
  assert.equal(isEarned(first, p, {}), true);
});
