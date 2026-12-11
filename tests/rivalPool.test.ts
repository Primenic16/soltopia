// Daily Rival question pool. The market below is a made-up test fixture, not market data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPool, TEMPLATES, type PoolCoin, type RivalMarket } from "../src/lib/market/rivalPool.ts";
import { buildDailyRival, RIVAL_QUESTIONS, seeded } from "../src/lib/market/rival.ts";
import type { QuestionStep } from "../src/lib/lesson/types.ts";

function fixture(seed = "fx"): RivalMarket {
  const r = seeded(seed);
  const coin = (i: number, id: string, name: string, price: number, extra: Partial<PoolCoin> = {}): PoolCoin => {
    const circ = 1e6 * (1 + r() * 5000);
    const spark = Array.from({ length: 168 }, (_, h) => price * (1 + Math.sin(h / (10 + i)) * 0.04 + (h / 168) * (r() - 0.5) * 0.3));
    return {
      id, name, symbol: `t${i}`, price, mcap: price * circ, vol: price * circ * (0.01 + r() * 0.2), rank: i + 1,
      circ, max: i % 3 === 0 ? circ * (1 + r() * 3) : null, high24: price * (1 + r() * 0.08), low24: price * (1 - r() * 0.08),
      ath: price * (1.1 + r() * 5), athPct: -(5 + r() * 85), athDate: `${2017 + Math.floor(r() * 9)}-0${1 + Math.floor(r() * 8)}-15T00:00:00Z`, atl: price / (2 + r() * 300),
      spark, h1: (r() - 0.5) * 3, h24: (r() - 0.5) * 16, d7: (r() - 0.5) * 40, d30: (r() - 0.5) * 80, y1: (r() - 0.5) * 300, ...extra,
    };
  };
  const coins = Array.from({ length: 50 }, (_, i) => coin(i, i === 2 ? "solana" : i === 1 ? "ethereum" : `coin-${i}`, i === 2 ? "Solana" : i === 1 ? "Ethereum" : `Coin ${i}`, 1000 / (i + 1) ** 1.5));
  coins[3] = { ...coin(3, "tether", "Tether", 1.0001), symbol: "usdt", d7: 0.01, h24: 0 };
  coins[6] = { ...coin(6, "usd-coin", "USDC", 0.9996), symbol: "usdc", d7: -0.02, h24: 0.01 };
  coins.sort((a, b) => b.mcap - a.mcap).forEach((c, i) => (c.rank = i + 1));
  const solana = [coins.find((c) => c.id === "solana")!, ...Array.from({ length: 10 }, (_, i) => coin(i + 3, `sol-tok-${i}`, `SolToken ${i}`, 5 / (i + 1)))];
  return {
    coins, solana,
    trending: Array.from({ length: 10 }, (_, i) => ({ id: i < 3 ? coins[i * 7].id : `hype-${i}`, name: i < 3 ? coins[i * 7].name : `Hype ${i}`, symbol: `h${i}`, rank: i % 4 === 3 ? null : 5 + i * 90 })),
    global: { totalMarketCapUsd: 3.1e12, btcDominance: 56.3, ethDominance: 11.2, change24h: -1.4 },
    fetchedAt: "2026-12-11T00:05:00Z",
  };
}

function wellFormed(s: QuestionStep) {
  assert.ok(s.prompt.length > 5, s.id);
  assert.ok(s.data?.provider === "CoinGecko", `${s.id} has a source`);
  if (s.kind === "choice") {
    assert.ok(s.choices.some((c) => c.id === s.answer), `${s.id} answer is a choice`);
    assert.equal(new Set(s.choices.map((c) => c.id)).size, s.choices.length, `${s.id} unique ids`);
    assert.equal(new Set(s.choices.map((c) => c.label)).size, s.choices.length, `${s.id} unique labels`);
    assert.ok(s.choices.length >= 2 && s.choices.length <= 5, `${s.id} choice count`);
  }
  if (s.kind === "bar-pick") assert.ok(s.answer >= 0 && s.answer < s.bars.length, s.id);
  if (s.kind === "order") assert.equal(new Set(s.items).size, s.items.length, s.id);
  if (s.kind === "match") assert.equal(new Set(s.pairs.map((p) => p.right)).size, s.pairs.length, s.id);
  // Every question puts real data on screen: bars, a table, a chart or a line/donut.
  const shows = s.kind === "bar-pick" || s.kind === "chart-pick" || !!s.table || !!s.visual;
  assert.ok(shows, `${s.id} shows its data`);
  assert.doesNotMatch(`${s.prompt} ${s.explain}`, /\b(you should buy|you should sell|will go up|will go down|guaranteed)\b/i, s.id);
}

test("at least 75 different question templates across all 6 worlds", () => {
  assert.ok(TEMPLATES.length >= 75, `only ${TEMPLATES.length}`);
  assert.equal(new Set(TEMPLATES.map((t) => t.id)).size, TEMPLATES.length);
  for (let w = 1; w <= 6; w++) assert.ok(TEMPLATES.filter((t) => t.world === w).length >= 8, `world ${w}`);
});

test("a rich day builds most templates, every one well formed with its data shown", () => {
  for (const day of ["2026-12-11", "2026-12-12", "2026-12-13"]) {
    const pool = buildPool(day, fixture(day));
    assert.ok(pool.length >= 65, `${day}: only ${pool.length} built`);
    pool.forEach((q) => wellFormed(q.step));
  }
});

test("level gates the worlds, 8 questions, at least 2 from the newest world", () => {
  const m = fixture();
  for (let lv = 1; lv <= 6; lv++) {
    const r = buildDailyRival("2026-12-11", [], m, lv);
    assert.equal(r.steps.length, RIVAL_QUESTIONS);
    assert.equal(RIVAL_QUESTIONS, 8);
    const worlds = r.steps.map((s) => Number(/rival-w(\d)/.exec(s.id)?.[1]));
    assert.ok(worlds.every((w) => w <= lv), `level ${lv}: ${worlds}`);
    assert.ok(worlds.filter((w) => w === lv).length >= 2, `level ${lv} newest world`);
    assert.equal(new Set(r.steps.map((s) => s.id)).size, 8, "no duplicates");
  }
});

test("same day and level, same quiz; the next day avoids yesterday's questions", () => {
  const m = fixture();
  assert.deepEqual(buildDailyRival("2026-12-11", [], m, 6), buildDailyRival("2026-12-11", [], m, 6));
  const a = new Set(buildDailyRival("2026-12-11", [], m, 6).steps.map((s) => s.id));
  const b = buildDailyRival("2026-12-12", [], m, 6).steps.map((s) => s.id);
  assert.ok(b.filter((id) => a.has(id)).length <= 1, "at most one repeat day to day");
});
