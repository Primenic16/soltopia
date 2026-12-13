import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyTopia, shareReward, readTopia, EARN } from "../src/lib/topia.ts";

test("X share reward: paid once per day, again the next day, kept through a save round-trip", () => {
  const now = new Date("2026-12-13T10:00:00Z");
  const a = shareReward(emptyTopia(), "2026-12-13", now);
  assert.equal(a.topia, EARN.shareX);
  assert.equal(a.state.balance, EARN.shareX);
  const b = shareReward(a.state, "2026-12-13", now);
  assert.equal(b.topia, 0);
  assert.equal(b.state.balance, EARN.shareX);
  const saved = readTopia(JSON.parse(JSON.stringify(b.state)));
  assert.equal(shareReward(saved, "2026-12-13", now).topia, 0);
  const c = shareReward(saved, "2026-12-14", now);
  assert.equal(c.topia, EARN.shareX);
  assert.equal(c.state.balance, EARN.shareX * 2);
});

test("referral reward: 200 per confirmed friend, nothing for zero", async () => {
  const { referralReward } = await import("../src/lib/topia.ts");
  const now = new Date("2026-12-13T10:00:00Z");
  assert.equal(referralReward(emptyTopia(), 0, "referral-1", now).balance, 0);
  const t = referralReward(emptyTopia(), 2, "referral-1", now);
  assert.equal(t.balance, 2 * EARN.referral);
  assert.equal(referralReward(t, 1, "referral-2", now).balance, 3 * EARN.referral);
});
