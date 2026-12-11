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
  assert.equal(b.state.topia?.chests.length, 1);
});

test("Daily Quest pays a Palm basket; Daily Rival pays coins and a chest on a win, once a day", () => {
  const q = applyQuestResult(emptyProgression(), day, 8, 10, now);
  assert.equal(q.state.topia?.chests[0].size, "small");
  const r = applyRivalResult(q.state, day, day, 6, 8, 4, now);
  // 8 quest answers + Rival played 5 + win 15 (a 1-day streak pays no extra)
  assert.equal(q.state.topia?.balance, 8);
  assert.equal(r.state.topia?.balance, 8 + 5 + 15);
  assert.equal(r.state.topia?.chests.length, 2);
  const again = applyRivalResult(r.state, day, day, 8, 8, 4, now);
  assert.equal(again.state.topia?.balance, 28);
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
