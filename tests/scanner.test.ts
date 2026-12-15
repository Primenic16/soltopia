import { test } from "node:test";
import assert from "node:assert/strict";
import { ADVICE_WORDS, addressKind, buildResult, chargeScan, checkAddress, riskFlags, scanThenCharge, SCAN_PRICE, timeframeFor, toCandles, usdPrice, type ScanResponse, type ScanResult } from "../src/lib/scanner/scan.ts";
import { makeLimiter } from "../src/lib/scanner/rateLimit.ts";
import { emptyTopia } from "../src/lib/topia.ts";

const JUP = "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN";
const USDC_BASE = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const NOW = Date.parse("2026-12-14T09:00:00Z");
const DAY = 86_400_000;

/* ---------- address validation ---------- */

test("addresses: Solana base58 32-44 chars and EVM 0x+40 hex are recognised", () => {
  assert.equal(addressKind(JUP), "solana");
  assert.equal(addressKind(`  ${JUP}\n`), "solana");
  assert.equal(addressKind(USDC_BASE), "evm");
  assert.equal(addressKind("So11111111111111111111111111111111111111112"), "solana");
  assert.equal(addressKind("abc"), null);
  assert.equal(addressKind("0x1234"), null);
  assert.equal(addressKind(`${USDC_BASE}00`), null);
  assert.equal(addressKind("JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDv0O"), null, "0 and O are not base58");
  assert.equal(addressKind("x".repeat(45)), null, "too long for Solana");
  assert.equal(addressKind("<script>alert(1)</script>"), null);
});

test("checkAddress: empty, junk and wrong-network inputs get plain-words errors; EVM is lower-cased", () => {
  assert.equal(checkAddress("", "solana").ok, false);
  assert.equal(checkAddress("hello", "solana").ok, false);
  const wrongNet = checkAddress(USDC_BASE, "solana");
  assert.ok(!wrongNet.ok && /Base or Ethereum/.test(wrongNet.error));
  const wrongNet2 = checkAddress(JUP, "base");
  assert.ok(!wrongNet2.ok && /Solana/.test(wrongNet2.error));
  assert.deepEqual(checkAddress(` ${JUP} `, "solana"), { ok: true, address: JUP, network: "solana" });
  assert.deepEqual(checkAddress(USDC_BASE, "base"), { ok: true, address: USDC_BASE.toLowerCase(), network: "base" });
});

/* ---------- charging only on success ---------- */

const fakeResult = { symbol: "JUP" } as ScanResult;

test("scanThenCharge: a found token charges exactly once", async () => {
  let calls = 0;
  const out = await scanThenCharge(async () => ({ ok: true, result: fakeResult }), () => (calls++, true));
  assert.equal(calls, 1);
  assert.equal(out.kind, "ok");
  assert.ok(out.kind === "ok" && out.charged === SCAN_PRICE);
});

test("scanThenCharge: not found, bad address, rate limit and network errors charge nothing", async () => {
  const fails: Extract<ScanResponse, { ok: false }>[] = [
    { ok: false, reason: "not-found", error: "CoinGecko has no token at that address on Solana." },
    { ok: false, reason: "invalid", error: "That doesn't look like a token address." },
    { ok: false, reason: "rate-limit", error: "Busy." },
    { ok: false, reason: "upstream", error: "Lost the signal." },
  ];
  for (const f of fails) {
    let calls = 0;
    const out = await scanThenCharge(async () => f, () => (calls++, true));
    assert.equal(calls, 0, f.reason);
    assert.equal(out.kind, "error");
    assert.ok(out.kind === "error" && /Nothing was charged/.test(out.message));
  }
  let calls = 0;
  const thrown = await scanThenCharge(async () => {
    throw new Error("offline");
  }, () => (calls++, true));
  assert.equal(calls, 0);
  assert.equal(thrown.kind, "error");
});

test("scanThenCharge: a failed payment (balance too low) hides the result", async () => {
  const out = await scanThenCharge(async () => ({ ok: true, result: fakeResult }), () => false);
  assert.equal(out.kind, "broke");
});

test("chargeScan takes 20 $TOPIA, and nothing when the balance is short", () => {
  const rich = { ...emptyTopia(), balance: 45, earned: 45 };
  const a = chargeScan(rich);
  assert.equal(a.ok, true);
  assert.equal(a.state.balance, 25);
  assert.equal(a.state.earned, 45, "spending never lowers lifetime earnings");
  const b = chargeScan({ ...emptyTopia(), balance: 19 });
  assert.equal(b.ok, false);
  assert.equal(b.state.balance, 19);
  assert.equal(chargeScan({ ...emptyTopia(), balance: 20 }).state.balance, 0);
});

/* ---------- risk flags ---------- */

const base = { network: "solana" as const, mintAuthority: "no" as const, freezeAuthority: "no" as const, liquidityUsd: 3_000_000, top10Pct: 12, firstPoolAt: new Date(NOW - 400 * DAY).toISOString(), gtScore: 90, honeypot: null };
const lvl = (f: ReturnType<typeof riskFlags>, id: string) => f.find((x) => x.id === id)?.level;

test("risk flags: an established token is all green", () => {
  const f = riskFlags(base, NOW);
  for (const id of ["mint", "freeze", "liquidity", "holders", "age", "score"]) assert.equal(lvl(f, id), "good", id);
  assert.equal(f.find((x) => x.id === "honeypot"), undefined, "honeypot only shows when CoinGecko knows");
});

test("risk flags: a fresh, thin, concentrated token shows red flags", () => {
  const f = riskFlags({ ...base, mintAuthority: "yes", freezeAuthority: "yes", liquidityUsd: 11_600, top10Pct: 62, firstPoolAt: new Date(NOW - 20 * 3600_000).toISOString(), gtScore: 30, honeypot: "yes" }, NOW);
  for (const id of ["mint", "freeze", "liquidity", "holders", "age", "score", "honeypot"]) assert.equal(lvl(f, id), "bad", id);
  assert.match(f.find((x) => x.id === "age")!.title, /20 hours/);
});

test("risk flags: middle values are amber, missing values say not available", () => {
  const mid = riskFlags({ ...base, liquidityUsd: 120_000, top10Pct: 42, firstPoolAt: new Date(NOW - 14 * DAY).toISOString(), gtScore: 55 }, NOW);
  for (const id of ["liquidity", "holders", "age", "score"]) assert.equal(lvl(mid, id), "warn", id);
  const none = riskFlags({ network: "base", mintAuthority: null, freezeAuthority: null, liquidityUsd: null, top10Pct: null, firstPoolAt: null, gtScore: null, honeypot: null }, NOW);
  for (const f of none) {
    assert.equal(f.level, "unknown", f.id);
    assert.match(f.title, /not available/, f.id);
  }
});

test("risk wording never gives buy/sell advice or predictions", () => {
  const all = [
    ...riskFlags(base, NOW),
    ...riskFlags({ ...base, mintAuthority: "yes", freezeAuthority: "yes", liquidityUsd: 10, top10Pct: 90, firstPoolAt: new Date(NOW - DAY / 2).toISOString(), gtScore: 5, honeypot: "yes" }, NOW),
    ...riskFlags({ ...base, liquidityUsd: 100_000, top10Pct: 35, gtScore: 50, honeypot: "no", firstPoolAt: new Date(NOW - 10 * DAY).toISOString() }, NOW),
    ...riskFlags({ network: "eth", mintAuthority: null, freezeAuthority: null, liquidityUsd: null, top10Pct: null, firstPoolAt: null, gtScore: null, honeypot: null }, NOW),
  ];
  for (const f of all) assert.doesNotMatch(`${f.title} ${f.detail}`, ADVICE_WORDS, f.id);
});

/* ---------- parsing real response shapes ---------- */

test("buildResult reads CoinGecko onchain fields; missing ones stay null, never invented", () => {
  const token = { data: { attributes: { address: JUP, name: "Jupiter", symbol: "JUP", image_url: "https://coin-images.coingecko.com/coins/images/34188/large/jup.png", coingecko_coin_id: "jupiter-exchange-solana", price_usd: "0.2002658497", fdv_usd: "1374121188.87", total_reserve_in_usd: "2956310.51", volume_usd: { h24: "1635770.01" }, market_cap_usd: null } } };
  const info = { data: { attributes: { gt_score: 89.6, holders: { count: 824414, distribution_percentage: { top_10: "64.7161" } }, mint_authority: "no", freeze_authority: "no", is_honeypot: "unknown" } } };
  const pools = { data: [
    { attributes: { address: "P2", name: "JUP / USDC", reserve_in_usd: "57165", volume_usd: { h24: "100" }, pool_created_at: "2026-06-16T00:25:35Z" }, relationships: { dex: { data: { id: "orca" } } } },
    { attributes: { address: "P1", name: "JUP / SOL", reserve_in_usd: "1365144.56", volume_usd: { h24: "372950.8" }, pool_created_at: "2024-03-19T03:11:43Z" }, relationships: { dex: { data: { id: "meteora" } } } },
  ] };
  const ohlcv = { data: { attributes: { ohlcv_list: [[1797206400, 0.2, 0.21, 0.19, 0.2003, 1], [1797120000, 0.21, 0.22, 0.2, 0.2014, 1], ["bad"]] } } };
  const r = buildResult("solana", JUP, { token, info, pools, ohlcv, chartPool: { address: "P1", name: "JUP / SOL", dex: "meteora", liquidityUsd: 1, volume24hUsd: 1, createdAt: null }, timeframe: "day" }, { token: "/t", info: "/i", pools: "/p", chart: "/c" }, "2026-12-14T09:00:00Z", NOW);
  assert.equal(r.priceUsd, 0.2002658497);
  assert.equal(r.liquidityUsd, 2956310.51);
  assert.equal(r.marketCapUsd, null, "null market cap stays null");
  assert.equal(r.holders, 824414);
  assert.equal(r.top10Pct, 64.7161);
  assert.equal(r.honeypot, null, '"unknown" is not a yes or no');
  assert.equal(r.pools[0].address, "P1", "deepest pool first");
  assert.equal(r.firstPoolAt, "2024-03-19T03:11:43.000Z");
  assert.deepEqual(r.chart?.candles.map((c) => c.c), [0.2014, 0.2003], "oldest first, bad rows dropped");
  assert.equal(lvl(r.flags, "holders"), "bad");
});

test("buildResult: EVM tokens never claim mint/freeze answers; unsafe image hosts are dropped", () => {
  const token = { data: { attributes: { symbol: "USDC", image_url: "http://evil.example/x.png" } } };
  const info = { data: { attributes: { mint_authority: "yes", freeze_authority: "yes" } } };
  const r = buildResult("base", USDC_BASE.toLowerCase(), { token, info, pools: null, ohlcv: null, chartPool: null, timeframe: "hour" }, { token: "/t", info: "/i", pools: "/p", chart: null }, "2026-12-14T09:00:00Z", NOW);
  assert.equal(r.mintAuthority, null);
  assert.equal(r.freezeAuthority, null);
  assert.equal(r.imageUrl, null);
  assert.equal(r.chart, null);
  assert.equal(r.priceUsd, null);
});

test("chart timeframe: day candles from a week old, hour candles for younger tokens", () => {
  assert.equal(timeframeFor(new Date(NOW - 30 * DAY).toISOString(), NOW), "day");
  assert.equal(timeframeFor(new Date(NOW - 2 * DAY).toISOString(), NOW), "hour");
  assert.equal(timeframeFor(null, NOW), "hour");
  assert.deepEqual(toCandles(null), []);
});

test("prices stay readable at any size", () => {
  assert.equal(usdPrice(64210.4), "$64,210");
  assert.equal(usdPrice(1.234), "$1.23");
  assert.equal(usdPrice(0.2002658497), "$0.2003");
  assert.equal(usdPrice(0.00001234), "$0.00001234");
});

test("rate limit: 8 scans a minute per caller, then a wait", () => {
  const allow = makeLimiter(8, 60_000);
  for (let i = 0; i < 8; i++) assert.equal(allow("a", NOW + i).ok, true);
  const no = allow("a", NOW + 10);
  assert.equal(no.ok, false);
  assert.ok(no.retryAfterS > 0 && no.retryAfterS <= 60);
  assert.equal(allow("b", NOW + 10).ok, true, "other callers are not affected");
  assert.equal(allow("a", NOW + 60_001).ok, true, "the window slides");
});
