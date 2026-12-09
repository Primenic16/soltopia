// World 1 real-data builders: answers come from the data; unclear data is skipped.
import { test } from "node:test";
import assert from "node:assert/strict";
import { key, showsData } from "./answer.ts";
import { buildCoinRanking, buildStablecoinPeg, buildSupplyCheck, type BasicsRow } from "../src/lib/market/basics.ts";

const row = (id: string, name: string, price: number, cap: number, change: number, circ: number | null, max: number | null): BasicsRow => ({
  id, name, symbol: id.slice(0, 3), current_price: price, market_cap: cap, price_change_percentage_24h: change, market_cap_rank: null, circulating_supply: circ, max_supply: max,
});
const T = "2026-12-09T10:00:00Z";
const rows = (): BasicsRow[] => [
  row("bitcoin", "Bitcoin", 90000, 1.79e12, -1.2, 19.9e6, 21e6),
  row("ethereum", "Ethereum", 3000, 3.6e11, 2.1, 1.2e8, null),
  row("solana", "Solana", 140, 140 * 5.5e8, 3.4, 5.5e8, null),
  row("usd-coin", "USDC", 0.9998, 7.5e10, 0.01, 7.5e10, null),
  row("tether", "Tether", 1.0002, 1.8e11, 0.0, 1.8e11, null),
];
const ans = (q: { choices?: { id: string; label: string }[]; answer: string | number }) => q.choices!.find((c) => c.id === q.answer)!.label;

test("coin ranking: right answers from the data, all carry CoinGecko data", () => {
  const qs = buildCoinRanking(rows(), T);
  assert.equal(qs.length, 3);
  assert.equal(ans(qs[0] as never), "$900");
  assert.equal(key(qs[1]), "Bitcoin>Ethereum>Solana");
  assert.equal(qs[2].answer, "tether", "the biggest $1 coin is bigger than SOL here");
  for (const q of qs) assert.equal(q.data?.provider, "CoinGecko");
});

test("supply check: share bucket, the one capped coin, market cap maths", () => {
  const qs = buildSupplyCheck(rows(), T);
  const byId = Object.fromEntries(qs.map((q) => [q.id, q]));
  assert.equal(byId["supply-btc-share"].answer, "80to99"); // 94.8%
  assert.match(String(key(byId["supply-capped"])), /^Bitcoin=Capped at 21 million\|Ethereum=No cap/);
  assert.match(ans(byId["supply-cap-math"] as never), /77\.0 billion/);
});

test("supply check skips unclear data", () => {
  const r = rows();
  r[0].circulating_supply = 0.8 * 21e6 + 1000; // right on the 80% edge
  r[2].market_cap = r[2].market_cap * 1.2; // CoinGecko cap disagrees with price × supply
  r[1].max_supply = 1e9; // two capped coins: no single answer
  assert.equal(buildSupplyCheck(r, T).length, 0);
});

test("stablecoin peg: holding $1, which is the stablecoin, which moved less", () => {
  const qs = buildStablecoinPeg(rows(), T);
  assert.deepEqual(qs.map(key), ["yes", "usd-coin", "USDC"]);
  const off = rows();
  off[3].current_price = 0.97;
  assert.equal(buildStablecoinPeg(off, T)[0].answer, "no");
  const edge = rows();
  edge[3].current_price = 0.99; // exactly a cent away: too close to call
  assert.notEqual(buildStablecoinPeg(edge, T)[0]?.id, "peg-usdc");
});

test("number options rotate so the right answer isn't always in one slot", () => {
  const slots = new Set<number>();
  for (const p of [90000, 91234, 88800, 95010, 101003, 77777]) {
    const r = rows();
    r[0].current_price = p;
    const q = buildCoinRanking(r, T)[0] as { choices: { id: string }[]; answer: string | number };
    slots.add(q.choices.findIndex((c) => c.id === q.answer));
  }
  assert.ok(slots.size >= 2);
});
