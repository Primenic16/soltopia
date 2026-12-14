import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMissionResult, applyQuestResult, applyRivalResult, emptyProgression, migrate } from "../src/lib/progression.ts";
import { buy, CHESTS, emptyTopia, grant, openChest, readTopia } from "../src/lib/topia.ts";

const now = new Date("2026-12-11T10:00:00Z");
const day = "2026-12-11";

test("first clear pays 10 $TOPIA once; replays pay nothing", () => {
  const a = applyMissionResult(emptyProgression(), { missionId: "cb-01", stars: 3, conquered: false }, now, day);
  assert.equal(a.award.topia.topia, 10);
  assert.equal(a.state.topia?.balance, 10);
  const b = applyMissionResult(a.state, { missionId: "cb-01", stars: 3, conquered: false }, now, day);
  assert.equal(b.award.topia.topia, 0);
  assert.equal(b.state.topia?.balance, 10);
});

test("a CoinGecko Challenge pays a Coral chest once", () => {
  const a = applyMissionResult(emptyProgression(), { missionId: "cb-mastery", stars: 2, conquered: true, mastery: true }, now, day);
  assert.equal(a.award.topia.chest, "large");
  const b = applyMissionResult(a.state, { missionId: "cb-mastery", stars: 3, conquered: true, mastery: true }, now, day);
  assert.equal(b.state.topia?.chests.filter((c) => c.size === "large").length, 1, "one Coral chest (plus the day's Palm basket)");
});

test("Daily Quest pays a Palm basket; Daily Rival pays coins and a chest on a win, once a day", () => {
  const q = applyQuestResult(emptyProgression(), day, 8, 10, now);
  assert.equal(q.state.topia?.chests[0].size, "small");
  const r = applyRivalResult(q.state, day, day, 6, 8, 4, now);
  // 8 quest answers; Rival 6/8 right keeps 75%: played round(5×.75)=4, win round(15×.75)=11
  assert.equal(q.state.topia?.balance, 8);
  assert.equal(r.state.topia?.balance, 8 + 4 + 11);
  assert.equal(r.state.topia?.chests.length, 2);
  const again = applyRivalResult(r.state, day, day, 8, 8, 4, now);
  assert.equal(again.state.topia?.balance, 23);
});

test("opening a chest adds its $TOPIA once", () => {
  const t = grant(emptyTopia(), { topia: 0, chest: "medium" }, "rival-x", now);
  const o = openChest(t, "rival-x", now);
  assert.equal(o.topia, CHESTS.medium.topia);
  assert.equal(openChest(o.state, "rival-x", now).topia, 0);
});

test("buying needs enough $TOPIA and only once", () => {
  const t = { ...emptyTopia(), balance: 30 };
  assert.equal(buy(t, "hat", 40).ok, false);
  const b = buy(t, "hat", 20);
  assert.equal(b.state.balance, 10);
  assert.equal(buy(b.state, "hat", 5).ok, false);
});

test("$TOPIA survives a reload; junk becomes empty", () => {
  const a = applyMissionResult(emptyProgression(), { missionId: "x", stars: 1, conquered: true }, now, day);
  assert.equal(migrate(JSON.parse(JSON.stringify(a.state))).topia?.balance, 15);
  assert.deepEqual(readTopia({ balance: -3, chests: "no" }), emptyTopia());
});

test("earn mix: streak extra pays once a day, capped", async () => {
  const { streakExtra, readTopia, EARN } = await import("../src/lib/topia.ts");
  const t = readTopia(undefined);
  assert.equal(streakExtra(t, "2026-12-11", 1).line, null);
  const a = streakExtra(t, "2026-12-11", 3);
  assert.equal(a.line?.topia, 3 * EARN.streakPerDay);
  assert.equal(streakExtra(a.state, "2026-12-11", 3).line, null);
  assert.equal(streakExtra(t, "2026-12-12", 99).line?.topia, EARN.streakMax);
});

test("earn mix: a world's worth of play affords the small chest", async () => {
  const { EARN, CHESTS } = await import("../src/lib/topia.ts");
  const world1 = 80 * EARN.perRightAnswer + 10 * EARN.missionFirstClear + EARN.worldRestored;
  assert.ok(world1 >= CHESTS.small.topia);
  assert.ok(10 * EARN.missionFirstClear < CHESTS.large.topia * 2);
});

test("better answers, bigger cut; wrong answers shrink it but never take $TOPIA away", async () => {
  const { EARN } = await import("../src/lib/topia.ts");
  const run = (correct: number, total: number) =>
    applyMissionResult(emptyProgression(), { missionId: "cb-01", stars: 3, conquered: false, correct, total }, now, day).award.topia;
  const all = run(6, 6), five = run(5, 6), none = run(0, 6);
  assert.equal(all.topia, 6 * EARN.perRightAnswer + EARN.missionFirstClear);
  assert.equal(all.cut?.pct, 100);
  assert.equal(five.topia, 5 * EARN.perRightAnswer + Math.round(EARN.missionFirstClear * 5 / 6));
  assert.equal(five.cut?.pct, 83);
  assert.ok(none.topia === 0 && all.topia > five.topia);
});

test("a streak freeze costs 20 $TOPIA and covers one missed day", async () => {
  const { buyFreeze, STREAK_FREEZE } = await import("../src/lib/topia.ts");
  const { liveStreak } = await import("../src/lib/progression.ts");
  assert.equal(buyFreeze({ ...emptyTopia(), balance: 19 }).ok, false);
  const b = buyFreeze({ ...emptyTopia(), balance: 45 });
  assert.ok(b.ok);
  assert.equal(b.state.balance, 45 - STREAK_FREEZE.price);
  assert.equal(b.state.freezes, 1);
  // Played on the 9th with a 4-day streak, missed the 10th, plays on the 11th.
  const p = { ...emptyProgression(), streak: 4, lastDay: "2026-12-09", topia: b.state };
  assert.equal(liveStreak(p, day), 4);
  const a = applyMissionResult(p, { missionId: "cb-01", stars: 3, conquered: false }, now, day);
  assert.equal(a.state.streak, 5);
  assert.equal(readTopia(a.state.topia).freezes, 0);
  // Without a freeze the streak resets.
  const c = applyMissionResult({ ...p, topia: emptyTopia() }, { missionId: "cb-01", stars: 3, conquered: false }, now, day);
  assert.equal(c.state.streak, 1);
  assert.equal(buyFreeze({ ...emptyTopia(), balance: 999, freezes: STREAK_FREEZE.max }).ok, false);
});

test("the day's first mission earns a Palm basket, once a day", () => {
  const a = applyMissionResult(emptyProgression(), { missionId: "cb-01", stars: 3, conquered: false }, now, day);
  assert.equal(a.award.topia.chest, "small");
  assert.deepEqual(a.state.topia?.chests.map((c) => c.size), ["small"]);
  const b = applyMissionResult(a.state, { missionId: "cb-02", stars: 3, conquered: false }, now, day);
  assert.equal(b.award.topia.chest, null);
  assert.equal(b.state.topia?.chests.length, 1);
  const c = applyMissionResult(b.state, { missionId: "cb-01", stars: 3, conquered: false }, new Date("2026-12-12T10:00:00Z"), "2026-12-12");
  assert.equal(c.award.topia.chest, "small", "a replay counts on a new day");
  assert.equal(c.state.topia?.chests.length, 2);
});
