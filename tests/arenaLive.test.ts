import { test } from "node:test";
import assert from "node:assert/strict";
import { buildArenaLive, LIVE_MAX, LIVE_MAX_AGE_MS, type ArenaLiveData } from "../src/lib/market/arenaLive.ts";
import { arrangeSteps } from "../src/lib/lesson/arrange.ts";
import type { ChoiceStep } from "../src/lib/lesson/types.ts";

const now = new Date("2026-12-13T12:00:00Z");
const at = (minsAgo: number) => new Date(now.getTime() - minsAgo * 60_000).toISOString();

// Test fixture only (never shown to players): shaped like the CoinGecko responses.
function data(minsAgo = 3): ArenaLiveData {
  return {
    markets: {
      fetchedAt: at(minsAgo),
      coins: [
        { id: "bitcoin", name: "Bitcoin", symbol: "btc", mcap: 1800e9, h24: 1.8 },
        { id: "ethereum", name: "Ethereum", symbol: "eth", mcap: 420e9, h24: -2.4 },
        { id: "solana", name: "Solana", symbol: "sol", mcap: 90e9, h24: -3.1 },
        { id: "binancecoin", name: "BNB", symbol: "bnb", mcap: 88e9, h24: 0.2 },
        { id: "dogecoin", name: "Dogecoin", symbol: "doge", mcap: 30e9, h24: 4.0 },
      ],
    },
    global: { fetchedAt: at(minsAgo), btcDominance: 56.3, fearGreed: { value: 28 } },
    trending: { fetchedAt: at(minsAgo), coins: ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta"].map((n) => ({ id: n, name: n[0].toUpperCase() + n.slice(1), symbol: n.slice(0, 3) })) },
  };
}

const right = (q: ChoiceStep) => q.choices.find((c) => c.id === q.answer)!.label;

test("arena live: 2 or 3 questions per fight, every world, with unique answers and a CoinGecko source", () => {
  for (let w = 1; w <= 6; w++)
    for (const seed of ["a", "b", "c", "d", "e"]) {
      const qs = buildArenaLive(data(), w, seed, now);
      assert.ok(qs.length >= 2 && qs.length <= LIVE_MAX, `world ${w} seed ${seed}: ${qs.length}`);
      assert.equal(new Set(qs.map((q) => q.id)).size, qs.length, "no repeated question");
      for (const q of qs) {
        assert.equal(new Set(q.choices.map((c) => c.label)).size, q.choices.length, `duplicate answers in ${q.id}`);
        assert.ok(q.choices.some((c) => c.id === q.answer));
        assert.equal(q.data?.provider, "CoinGecko");
        assert.doesNotMatch(q.prompt + q.explain, /will (go|rise|fall)|should (buy|sell)|\bbuy\b|\bsell\b/i, "facts only");
      }
    }
});

test("arena live: each correct answer matches the data", () => {
  const seen = new Set<string>();
  for (let w = 1; w <= 6; w++)
    for (const seed of "abcdefghij") {
      for (const q of buildArenaLive(data(), w, seed, now)) {
        seen.add(q.id);
        if (q.id === "live:mcap") {
          const names = q.choices.map((c) => c.label.replace(/ \(.*\)$/, ""));
          const caps = names.map((n) => data().markets!.coins.find((c) => c.name === n)!.mcap);
          assert.equal(right(q).replace(/ \(.*\)$/, ""), names[caps.indexOf(Math.max(...caps))]);
        }
        if (q.id === "live:move") {
          const sym = q.prompt.match(/Did (\w+) go/)![1].toLowerCase();
          const c = data().markets!.coins.find((x) => x.symbol === sym)!;
          assert.ok(Math.abs(c.h24!) >= 0.5, "too-close moves are skipped");
          assert.equal(right(q), c.h24! > 0 ? "Up" : "Down");
        }
        if (q.id === "live:trending") assert.equal(right(q), "Alpha");
        if (q.id === "live:feargreed") assert.equal(right(q), "Fear");
        if (q.id === "live:dominance") assert.equal(right(q), "50% to 60%");
      }
    }
  assert.deepEqual([...seen].sort(), ["live:dominance", "live:feargreed", "live:mcap", "live:move", "live:trending"]);
});

test("arena live: falls back to no live questions when data is missing or stale", () => {
  assert.deepEqual(buildArenaLive(null, 1, "a", now), []);
  assert.deepEqual(buildArenaLive({ markets: null, global: null, trending: null }, 3, "a", now), []);
  const stale = data(LIVE_MAX_AGE_MS / 60_000 + 1);
  assert.deepEqual(buildArenaLive(stale, 5, "a", now), []);
  // One stale part is dropped on its own: only the fresh parts are used.
  const mixed = { ...data(), global: data(20).global };
  for (const q of buildArenaLive(mixed, 5, "a", now)) assert.notEqual(q.data?.endpoint, "/global");
});

test("arena live: values too close to call are skipped", () => {
  const d = data();
  d.global = { fetchedAt: at(2), btcDominance: 50.5, fearGreed: { value: 50 } };
  for (const seed of "abcdef") for (const q of buildArenaLive(d, 5, seed, now)) assert.ok(!["live:feargreed", "live:dominance"].includes(q.id));
});

test("arena live: the same fight keeps the same questions, and arrangeSteps keeps answers valid", () => {
  assert.deepEqual(buildArenaLive(data(), 2, "x", now), buildArenaLive(data(), 2, "x", now));
  const qs = arrangeSteps(buildArenaLive(data(), 1, "x", now), "arena|x") as ChoiceStep[];
  for (const q of qs) assert.ok(q.choices.some((c) => c.id === q.answer));
});

test("arena live: Ravi (World 6, Solana) asks about SOL's 24h move", () => {
  for (const seed of "abcdef") {
    const q = buildArenaLive(data(), 6, seed, now).find((x) => x.id === "live:move");
    assert.ok(q, "world 6 leads with the move question");
    assert.match(q.prompt, /Did SOL go/);
    assert.equal(right(q), "Down");
  }
});
