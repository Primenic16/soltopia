// Arnold's coin of the shift. Rows are made-up test fixtures, not market data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { bandOf, buildCoinDesk, descriptionExcerpt, eligible, isLegit, PAPER_CATEGORY, pickCoin, pickCoins, shiftOf, type DeskCoinRow } from "../src/lib/market/coinDesk.ts";
import { isCorrect } from "../src/lib/lesson/engine.ts";

const row = (rank: number, extra: Partial<DeskCoinRow> = {}): DeskCoinRow => ({
  id: `coin-${rank}`, symbol: `c${rank}`, name: `Coin ${rank}`, current_price: 10 / rank, market_cap: 1e12 / rank, total_volume: 1e9 / rank, market_cap_rank: rank,
  circulating_supply: 1e9, max_supply: rank % 2 ? 2e9 : null, total_supply: 1e9, high_24h: 11 / rank, low_24h: 9 / rank,
  ath: 40 / rank, ath_change_percentage: -60 - (rank % 20), ath_date: "2021-11-10T00:00:00Z", atl: 0.1 / rank, atl_date: "2019-03-01T00:00:00Z",
  sparkline7d: [1, 2, 3], change: { h1: 0.2, h24: rank % 3 ? 2.5 : -3.1, d7: rank % 4 ? -6 : 4, d30: 10, y1: -20 }, ...extra,
});
const rows = Array.from({ length: 500 }, (_, i) => row(i + 1));
rows[4] = row(5, { id: "tether", symbol: "usdt", name: "Tether", current_price: 1 });
rows[9] = row(10, { id: "wrapped-bitcoin", symbol: "wbtc", name: "Wrapped Bitcoin" });

test("three 8-hour UTC shifts: high, mid, low cap", () => {
  assert.equal(bandOf(shiftOf(new Date("2026-12-11T03:00:00Z"))), "high");
  assert.equal(bandOf(shiftOf(new Date("2026-12-11T08:00:00Z"))), "mid");
  assert.equal(bandOf(shiftOf(new Date("2026-12-11T23:59:00Z"))), "low");
  assert.equal(shiftOf(new Date("2026-12-11T09:30:00Z")).key, "2026-12-11T08");
});

test("the coin sits in its band, never a stablecoin or wrapped copy, and changes day to day", () => {
  assert.ok(!eligible(rows, "high").some((r) => r.id === "tether" || r.id === "wrapped-bitcoin"));
  for (const [h, lo, hi] of [[1, 1, 20], [9, 21, 150], [17, 151, 500]] as const) {
    const seen = new Set<string>();
    for (let d = 1; d <= 6; d++) {
      const c = pickCoin(shiftOf(new Date(Date.UTC(2026, 11, d, h))), rows)!;
      assert.ok(c.market_cap_rank! >= lo && c.market_cap_rank! <= hi);
      seen.add(c.id);
    }
    assert.ok(seen.size >= 5, "different coins on different days");
  }
});

test("story comes from CoinGecko's description and data; low caps carry the risk line", () => {
  const s = shiftOf(new Date("2026-12-11T20:00:00Z"));
  const c = pickCoin(s, rows)!;
  const d = buildCoinDesk(s, c, { description: 'Coin X is a <a href="https://x">network</a> for payments. It launched in 2019. More text here that goes on.', genesisDate: "2019-01-03", categories: ["Layer 1 (L1)"], hashingAlgorithm: null, homepage: "https://example.org" }, "2026-12-11T16:01:00Z");
  assert.equal(d.band, "low");
  assert.match(d.story.intro!, /^Coin X is a network for payments\./);
  assert.match(d.story.warning!, /Not advice\. Low caps are risky/);
  assert.ok(d.story.facts.some((f) => f.includes(`#${c.market_cap_rank}`)));
  assert.equal(d.coin.coingeckoUrl, `https://www.coingecko.com/en/coins/${c.id}`);
  // No description: data only, no made-up intro.
  assert.equal(buildCoinDesk(s, c, null, "x").story.intro, null);
  assert.equal(descriptionExcerpt(""), null);
});

test("the question's answer checks out against the coin's own numbers", () => {
  for (let h = 0; h < 72; h += 8) {
    const s = shiftOf(new Date(Date.UTC(2026, 11, 11) + h * 3600_000));
    const q = buildCoinDesk(s, pickCoin(s, rows)!, null, "x").question;
    const ans = q.kind === "fill" ? JSON.stringify(q.answer) : q.kind === "choice" ? q.answer : null;
    assert.ok(ans !== null && isCorrect(q, q.kind === "fill" ? ans : ans), q.id);
    assert.ok(q.kind !== "chart-pick" && q.table, "shows its data");
  }
});

test("coin of the shift: high-cap shifts walk the featured coins, mid and low keep their band", () => {
  const withFeatured = rows.map((r) =>
    r.market_cap_rank === 1 ? { ...r, id: "bitcoin" } : r.market_cap_rank === 7 ? { ...r, id: "solana" } : r.market_cap_rank === 12 ? { ...r, id: "hyperliquid" } : r.market_cap_rank === 60 ? { ...r, id: "binancecoin" } : r,
  );
  const seen = new Set<string>();
  for (let d = 1; d <= 20; d++) seen.add(pickCoin(shiftOf(new Date(Date.UTC(2026, 11, d, 3))), withFeatured)!.id);
  assert.deepEqual([...seen].sort(), ["bitcoin", "hyperliquid", "solana"]);
  const mid = pickCoin(shiftOf(new Date(Date.UTC(2026, 11, 3, 10))), withFeatured)!;
  assert.ok(mid.market_cap_rank! >= 21 && mid.market_cap_rank! <= 150);
});

test("Arnold skips coins nobody trades: no volume, pinned price, missing changes, tokenised paper (owner 2026-12-13)", () => {
  const junk = [
    row(200, { id: "receivable", name: "Tradable NA Legal Receivables SSL", total_volume: 0, current_price: 1, sparkline7d: [1, 1, 1], change: { h1: null, h24: null, d7: 0, d30: 0, y1: null } }),
    row(201, { id: "dead", total_volume: 50 }),
    row(202, { id: "pinned", sparkline7d: [1, 1.001, 1] }),
    row(203, { id: "no-24h", change: { h1: null, h24: null, d7: 3, d30: 1, y1: null } }),
    row(204, { id: "paper", name: "Acme Tokenized Bond" }),
  ];
  const low = eligible([...rows.slice(0, 199), ...junk, ...rows.slice(205)], "low");
  for (const j of junk) assert.ok(!low.some((r) => r.id === j.id), j.id);
  assert.ok(low.some((r) => r.id === "coin-206"));
  assert.ok(isLegit(rows[300]));
});

test("the fallback walk starts with the shift's coin and never repeats", () => {
  const s = shiftOf(new Date("2026-12-13T21:00:00Z"));
  const list = pickCoins(s, rows, 6);
  assert.equal(list[0].id, pickCoin(s, rows)!.id);
  assert.equal(new Set(list.map((r) => r.id)).size, 6);
  assert.ok(PAPER_CATEGORY.test("Real World Assets (RWA)") && !PAPER_CATEGORY.test("Layer 1 (L1)") && !PAPER_CATEGORY.test("Hardware"));
});
