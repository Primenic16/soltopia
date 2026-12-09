// On-chain pool builders: pools found by token address, junk filtered, answers from the data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { key, showsData } from "./answer.ts";
import { buildOnchainActivity, buildPoolCheck, cleanTrending, solUsdcPools, SOL_MINT, USDC_MINT, type Pool } from "../src/lib/market/onchain.ts";

const T = "2026-12-09T12:00:00Z";
const pool = (o: Partial<Pool>): Pool => ({
  name: "SOL / USDC", dex: "orca", baseToken: SOL_MINT, quoteToken: USDC_MINT, liquidityUsd: 1e6, volume24hUsd: 1e6, buys24h: 1000, sells24h: 1000, createdAt: "2026-05-01T00:00:00Z", ...o,
});

test("SOL/USDC pools are found by token address, not by name; one per DEX", () => {
  const pools = [
    pool({ dex: "orca", liquidityUsd: 14.85e6, volume24hUsd: 71.4e6 }),
    pool({ dex: "raydium", liquidityUsd: 9.74e6 }),
    pool({ dex: "meteora", liquidityUsd: 2.53e6 }),
    pool({ dex: "meteora", liquidityUsd: 2.2e6 }),
    pool({ name: "SOL / USDC", dex: "fake", baseToken: "Fake111", liquidityUsd: 1.9e9 }),
    pool({ name: "MONERO / SOL", dex: "raydium-clmm", baseToken: "Xmr111", quoteToken: SOL_MINT, liquidityUsd: 1.93e9 }),
  ];
  const real = solUsdcPools(pools);
  assert.deepEqual(real.map((p) => p.dex), ["orca", "raydium", "meteora"]);
  assert.equal(real[2].liquidityUsd, 2.53e6, "biggest pool per DEX");

  const by = Object.fromEntries(buildPoolCheck(pools, T).map((q) => [q.id, q]));
  assert.equal(key(by["pool-deepest"]), "Orca");
  assert.equal(key(by["pool-slippage"]), "Orca/deeper");
  assert.equal(by["pool-turnover"], undefined, "71.4 / 14.85 = 4.8x sits near the 5x edge: skipped");
  const clear = pools.map((p) => (p.dex === "orca" && p.liquidityUsd === 14.85e6 ? { ...p, volume24hUsd: 30e6 } : p));
  assert.equal(buildPoolCheck(clear, T).find((q) => q.id === "pool-turnover")?.answer, "some", "30 / 14.85 = 2x");
});

test("turnover near a bucket edge is skipped", () => {
  const pools = [pool({ dex: "orca", liquidityUsd: 10e6, volume24hUsd: 48e6 }), pool({ dex: "raydium", liquidityUsd: 5e6 })];
  assert.ok(!buildPoolCheck(pools, T).some((q) => q.id === "pool-turnover"));
});

test("fewer than two real pools: no questions", () => {
  assert.deepEqual(buildPoolCheck([pool({})], T), []);
});

test("trending filter drops look-alike names, empty pools and quiet pools", () => {
  const raw = [
    pool({ name: "ՍЅᎠТ / ՍЅᎠТ", liquidityUsd: 1.09e9 }),
    pool({ name: "QRL / SOL", liquidityUsd: 0 }),
    pool({ name: "baton / PUMP", buys24h: 241, sells24h: 118 }),
    pool({ name: "LIANG / SOL" }),
  ];
  assert.deepEqual(cleanTrending(raw).map((p) => p.name), ["LIANG / SOL"]);
});

test("on-chain activity: age count, busiest pool, buys vs sells", () => {
  const pools = [
    pool({ name: "LIANG / SOL", dex: "pumpswap", createdAt: "2026-12-03T01:07:50Z", buys24h: 8905, sells24h: 8811 }),
    pool({ name: "CLAUDIA / SOL", dex: "pumpswap", createdAt: "2026-10-07T01:44:30Z", buys24h: 6912, sells24h: 6107 }),
    pool({ name: "RUMORS / SOL", dex: "pumpswap", createdAt: "2026-12-08T21:46:55Z", buys24h: 43664, sells24h: 36451 }),
    pool({ name: "QI / SOL", dex: "pumpswap", createdAt: "2026-10-09T04:48:07Z", buys24h: 1399, sells24h: 1375 }),
  ];
  const by = Object.fromEntries(buildOnchainActivity(pools, T).map((q) => [q.id, q]));
  assert.equal(by["chain-young"].answer, "2");
  assert.equal(key(by["chain-busiest"]), "RUMORS / SOL");
  assert.equal(key(by["chain-buys-sells"]), "buys/sells", "CLAUDIA: 6,912 buys vs 6,107 sells");
  assert.match(by["chain-buys-sells"].prompt, /CLAUDIA/);
});

test("every on-chain question shows its data", () => {
  const pools = [pool({ dex: "orca", liquidityUsd: 14.85e6, volume24hUsd: 30e6 }), pool({ dex: "raydium", liquidityUsd: 9.74e6 }), pool({ dex: "meteora", liquidityUsd: 2.53e6 })];
  const trending = ["A / SOL", "B / SOL", "C / SOL", "D / SOL"].map((name, i) => pool({ name, buys24h: 1000 * (i + 1) ** 2, sells24h: 700 * (i + 1) ** 2, createdAt: `2026-1${i % 2}-0${i + 1}T00:00:00Z` }));
  for (const q of [...buildPoolCheck(pools, T), ...buildOnchainActivity(trending, T)]) {
    assert.ok(showsData(q), `${q.id} shows its data`);
  }
});
