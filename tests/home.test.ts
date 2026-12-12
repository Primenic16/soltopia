// Home screen data: the per-day mission log, the week view and the world summaries. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMissionResult, applyPlacement, backfillMissionDays, emptyProgression, migrate, missionWeek } from "../src/lib/progression.ts";
import { homeData } from "../src/lib/home.ts";
import type { CampaignIndex, MissionSummary } from "../src/lib/campaign/types.ts";

const sum = (world: string, id: string, num: number, kind: "story" | "mastery" = "story"): MissionSummary => ({ id, world, kind, num, title: id, goal: "g", questions: 3, live: 1 });
const world = (id: string, num: number, n: number, status: "live" | "planned" = "live") => ({
  id, num, status, title: id, blurb: "", art: {},
  missions: Array.from({ length: n }, (_, i) => sum(id, `${id}-${i + 1}`, i + 1)),
  mastery: sum(id, `${id}-m`, n + 1, "mastery"),
});
const campaign: CampaignIndex = { title: "t", worlds: [world("a", 1, 3), world("b", 2, 2), world("c", 3, 4, "planned")] };
const done = (s = emptyProgression(), ids: string[], day = "2026-12-10") =>
  ids.reduce((st, id) => applyMissionResult(st, { missionId: id, stars: 3, conquered: true }, new Date(`${day}T12:00:00Z`), day).state, s);

test("every finished mission, replays included, counts on its day", () => {
  let s = done(undefined, ["a-1", "a-2"], "2026-12-08");
  s = done(s, ["a-1"], "2026-12-10");
  assert.deepEqual(s.missionDays, { "2026-12-08": 2, "2026-12-10": 1 });
});

test("a passed skip test counts as one mission that day", () => {
  const r = applyPlacement(emptyProgression(), "a", "a-m", { correct: 5, total: 5, conquered: true, stars: 3 }, "2026-12-10", new Date("2026-12-10T12:00:00Z"));
  assert.equal(r.state.missionDays["2026-12-10"], 1);
});

test("the week runs Monday to Sunday around today", () => {
  const s = done(undefined, ["a-1"], "2026-12-07");
  const w = missionWeek(done(s, ["a-2", "a-3"], "2026-12-10"), "2026-12-10"); // a Thursday
  assert.equal(w.length, 7);
  assert.equal(w[0].day, "2026-12-07");
  assert.equal(w[6].day, "2026-12-13");
  assert.deepEqual(w.map((d) => d.count), [1, 0, 0, 2, 0, 0, 0]);
  assert.ok(w[3].isToday && w[4].isFuture && !w[2].isFuture);
});

test("old saves get only the days their records prove", () => {
  const rec = (first: string, last: string, completions: number) => ({ stars: 3 as const, conquered: true, completions, firstCompletedAt: first, lastCompletedAt: last });
  const days = backfillMissionDays({ x: rec("2026-12-01T12:00:00Z", "2026-12-01T12:00:00Z", 1), y: rec("2026-12-01T12:00:00Z", "2026-12-03T12:00:00Z", 4) });
  assert.deepEqual(days, { "2026-12-01": 2, "2026-12-03": 1 });
  const old = { ...emptyProgression(), missions: { x: rec("2026-12-01T12:00:00Z", "2026-12-01T12:00:00Z", 1) } } as Record<string, unknown>;
  delete old.missionDays;
  assert.deepEqual(migrate(old).missionDays, { "2026-12-01": 1 });
});

test("home data: progress, next mission and world states from the save only", () => {
  const fresh = homeData(campaign, emptyProgression());
  assert.equal(fresh.fresh, true);
  assert.equal(fresh.cleared, 0);
  assert.equal(fresh.playable, 4 + 3); // planned worlds don't count
  assert.equal(fresh.next?.mission.id, "a-1");
  assert.deepEqual(fresh.worlds.map((w) => w.state), ["open", "locked", "coming-soon"]);

  const h = homeData(campaign, done(undefined, ["a-1", "a-2", "a-3", "a-m", "b-1"]));
  assert.equal(h.fresh, false);
  assert.equal(h.cleared, 5);
  assert.equal(h.next?.mission.id, "b-2");
  assert.equal(h.next?.world.id, "b");
  assert.deepEqual(h.worlds.map((w) => [w.state, w.done, w.total, w.masteryDone]), [["complete", 4, 4, true], ["open", 1, 3, false], ["coming-soon", 0, 5, false]]); // counts include the CoinGecko Challenge

  const all = homeData(campaign, done(undefined, ["a-1", "a-2", "a-3", "a-m", "b-1", "b-2", "b-m"]));
  assert.equal(all.next, null);
});

test("Comic was dropped: an old save with a theme still loads, and the setting is gone", () => {
  const fresh = emptyProgression();
  assert.equal("theme" in fresh.profile, false);
  const old = JSON.parse(JSON.stringify(fresh));
  old.profile.name = "Alex";
  old.profile.onboarded = true;
  old.profile.theme = "comic";
  const m = migrate(old);
  assert.equal("theme" in m.profile, false);
  assert.equal(m.profile.name, "Alex");
  assert.equal(m.profile.onboarded, true);
  assert.equal("theme" in migrate({ ...old, profile: { ...old.profile, theme: "minimal" } }).profile, false);
});
