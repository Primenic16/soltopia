// Character coins and strength (content/charCoins.ts). The 24-hour numbers below are made-up test values, not market data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CHAR_COINS, STAT_COIN_IDS, STRENGTH_CAP, STRENGTH_MAX_AGE_MS, boosted, strengthOf, strengthPct, type CoinWeek } from "../src/content/charCoins.ts";
import { PLAYERS, TIER_PRICE, charPrice } from "../src/content/players.ts";
import { ARENA, exchange } from "../src/lib/arena.ts";

const now = new Date("2026-12-13T16:00:00Z");
const week = (d1: Record<string, number | null>, minsAgo = 5): CoinWeek => ({
  fetchedAt: new Date(now.getTime() - minsAgo * 60_000).toISOString(),
  coins: Object.fromEntries(Object.entries(d1).map(([id, v]) => [id, { d1: v, image: null }])),
});

test("every character has a locked coin; the owner's table, starters on USDC", () => {
  assert.deepEqual(Object.keys(CHAR_COINS).sort(), PLAYERS.map((c) => c.id).sort());
  assert.equal(CHAR_COINS.amara.id, "bitcoin");
  assert.equal(CHAR_COINS.jun.id, "ethereum");
  assert.equal(CHAR_COINS.valentina.id, "solana");
  assert.equal(CHAR_COINS.sofia.id, "hyperliquid");
  assert.equal(CHAR_COINS.rico.id, "binancecoin");
  for (const s of ["alex", "sam"]) assert.ok(CHAR_COINS[s].stable && CHAR_COINS[s].symbol === "USDC");
  // USDC is never fetched for stats.
  assert.ok(!STAT_COIN_IDS.includes("usd-coin"));
  assert.equal(STAT_COIN_IDS.length, 19);
  assert.equal(new Set(Object.entries(CHAR_COINS).filter(([, c]) => !c.stable).map(([, c]) => c.id)).size, 19, "no coin shared");
});

test("strength = 1 + 24-hour change, capped at ±30%", () => {
  const w = week({ bitcoin: 12, ethereum: -8, solana: 55, hyperliquid: -70 });
  assert.equal(strengthOf("amara", w, now).mult, 1.12);
  assert.equal(strengthPct(strengthOf("amara", w, now)), "112%");
  assert.equal(strengthOf("jun", w, now).mult, 0.92);
  assert.equal(strengthOf("valentina", w, now).mult, 1 + STRENGTH_CAP);
  assert.equal(strengthOf("sofia", w, now).mult, 1 - STRENGTH_CAP);
  assert.equal(strengthOf("valentina", w, now).d1, 55, "the sheet shows the real move; only the stat is capped");
});

test("the starters stay at ×1.00 whatever USDC does, even with no data", () => {
  for (const id of ["alex", "sam"]) {
    assert.deepEqual([strengthOf(id, week({ "usd-coin": 40 }), now).mult, strengthOf(id, week({ "usd-coin": 40 }), now).state], [1, "stable"]);
    assert.equal(strengthOf(id, null, now).mult, 1);
  }
});

test("missing or stale data falls back to ×1.00, marked unavailable", () => {
  assert.deepEqual([strengthOf("amara", null, now).mult, strengthOf("amara", null, now).state], [1, "unavailable"]);
  assert.equal(strengthOf("amara", week({ bitcoin: null }), now).state, "unavailable");
  assert.equal(strengthOf("amara", week({ ethereum: 5 }), now).state, "unavailable");
  const stale = week({ bitcoin: 20 }, STRENGTH_MAX_AGE_MS / 60_000 + 1);
  assert.deepEqual([strengthOf("amara", stale, now).mult, strengthOf("amara", stale, now).state], [1, "unavailable"]);
  // No coin (mentors, villains): always 100%.
  assert.equal(strengthOf(undefined, week({ bitcoin: 20 }), now).mult, 1);
});

test("the multiplier scales both HP and attack, the same way", () => {
  const s = strengthOf("amara", week({ bitcoin: 20 }), now);
  assert.equal(boosted(2875, s), 3450);
  const hit = exchange(true, 1000, false, 5000).toThem;
  assert.equal(boosted(hit, s), Math.round(hit * 1.2));
  const weak = strengthOf("jun", week({ ethereum: -20 }), now);
  assert.equal(boosted(ARENA.hp, weak), 2000);
});

test("prices are 500 / 1,000 / 2,500", () => {
  assert.deepEqual([TIER_PRICE[1], TIER_PRICE[2], TIER_PRICE[3]], [500, 1000, 2500]);
  assert.equal(charPrice(PLAYERS.find((c) => c.id === "amara")!), 2500);
});
