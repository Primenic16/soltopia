import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMissionResult, emptyProgression, type ProgressionState } from "../src/lib/progression.ts";
import type { AchievementDef } from "../src/lib/achievements.ts";
import type { CampaignIndex, MissionSummary } from "../src/lib/campaign/types.ts";
import { arenaMoment, detectMoments, MAKER_HANDLE, MOMENT_COOLDOWN_MS, pickMoment, postText, type Moment } from "../src/lib/moments.ts";

const sum = (world: string, id: string, num: number, kind: "story" | "mastery" = "story"): MissionSummary => ({ id, world, kind, num, title: `Title ${id}`, goal: "g", questions: 3, live: 1 });
const campaign: CampaignIndex = {
  title: "t",
  worlds: [{ id: "crypto-basics", num: 1, status: "live", title: "Crypto Basics", blurb: "", art: {}, missions: [sum("crypto-basics", "cb-1", 1), sum("crypto-basics", "cb-2", 2)], mastery: sum("crypto-basics", "cb-m", 3, "mastery") }],
};
const first: AchievementDef = { id: "first-mission", title: "First steps", description: "Clear your first mission.", art: "achv.first-mission", condition: { kind: "missions-cleared", count: 1 } };
const clear = (p: ProgressionState, id: string, day = "2026-12-14") => applyMissionResult(p, { missionId: id, stars: 3, conquered: true }, new Date(), day).state;

test("first mission: a mission moment and the badge, badge first", () => {
  const before = emptyProgression();
  const ms = detectMoments(before, clear(before, "cb-1"), campaign, [first]);
  assert.deepEqual(ms.map((m) => m.key), ["badge:first-mission", "mission:cb-1"]);
});

test("replays and unchanged saves make no moments", () => {
  const p = clear(emptyProgression(), "cb-1");
  assert.deepEqual(detectMoments(p, clear(p, "cb-1"), campaign, [first]), []);
});

test("clearing the mastery masters the world and unlocks the World 1 milestone islander", () => {
  const p = clear(clear(emptyProgression(), "cb-1"), "cb-2");
  const keys = detectMoments(p, clear(p, "cb-m"), campaign, []).map((m) => m.key);
  assert.equal(keys[0], "world:crypto-basics");
  assert.ok(keys.includes("islander:finn"), keys.join());
  assert.ok(!keys.includes("mission:cb-m"), "the mastery is the world moment, not a mission moment");
});

test("streak milestones fire once when crossed", () => {
  const a = { ...emptyProgression(), streak: 2 }, b = { ...a, streak: 3 };
  assert.deepEqual(detectMoments(a, b, campaign, []).map((m) => m.key), ["streak:3"]);
  assert.deepEqual(detectMoments(b, { ...b, streak: 4 }, campaign, []), []);
});

const mission: Moment = { key: "mission:x", kind: "mission", eyebrow: "", title: "", line: "", art: { slot: "s" }, brag: "b" };
const badge: Moment = { ...mission, key: "badge:y", kind: "badge" };

test("pickMoment: once per key, never stacks, cooldown only for small moments", () => {
  const now = 10 * MOMENT_COOLDOWN_MS;
  assert.equal(pickMoment([mission], new Set(), 0, now, false), mission);
  assert.equal(pickMoment([mission], new Set(["mission:x"]), 0, now, false), null);
  assert.equal(pickMoment([mission], new Set(), 0, now, true), null);
  assert.equal(pickMoment([mission], new Set(), now - 1000, now, false), null);
  assert.equal(pickMoment([mission, badge], new Set(), now - 1000, now, false), badge);
});

test("post text names Soltopia, tags the maker, no money talk", () => {
  const t = postText(arenaMoment({ key: "mentor:x", name: "Ellie", art: { slot: "s" } }));
  assert.ok(t.includes("Soltopia") && t.includes(MAKER_HANDLE), t);
  assert.ok(!/\b(buy|sell|price|moon|profit|invest)\b/i.test(t), t);
  assert.ok(t.length + 24 < 280, "fits a post with the link");
});
