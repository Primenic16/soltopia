import { test } from "node:test";
import assert from "node:assert/strict";
import { buildList, dedupe, FLOORS, LIST_SIZE, parsePoolList, passesFloor, pctChange, rowChips, type ListRow } from "../src/lib/scanner/lists.ts";

const NOW = Date.parse("2026-12-14T09:30:00Z");
const DAY = 86_400_000;

const row = (o: Partial<ListRow> & { address: string }): ListRow => ({
  name: o.address, symbol: o.address, imageUrl: null, priceUsd: 1, change24h: 10, volume24hUsd: 500_000, liquidityUsd: 400_000,
  poolName: `${o.address} / SOL`, poolCreatedAt: new Date(NOW - 100 * DAY).toISOString(), ...o,
});

test("floor: pools under $50k liquidity are out of both lists; gainers also need $100k volume and a real rise", () => {
  assert.equal(passesFloor(row({ address: "a", liquidityUsd: 49_999 }), "volume"), false);
  assert.equal(passesFloor(row({ address: "a", liquidityUsd: 50_000 }), "volume"), true);
  assert.equal(passesFloor(row({ address: "a", volume24hUsd: 99_999 }), "gainers"), false);
  assert.equal(passesFloor(row({ address: "a", volume24hUsd: 99_999 }), "volume"), true);
  assert.equal(passesFloor(row({ address: "a", change24h: -5 }), "gainers"), false, "a fall is not a rise");
  assert.equal(passesFloor(row({ address: "a", change24h: null }), "gainers"), false);
  assert.equal(passesFloor(row({ address: "a", liquidityUsd: null }), "volume"), false, "missing liquidity can't prove the floor");
  assert.equal(passesFloor(row({ address: "a", liquidityUsd: 720_999_278_354 }), "volume"), false, "impossible liquidity is a broken data point");
  assert.deepEqual(FLOORS.gainers, { liquidityUsd: 50_000, volume24hUsd: 100_000 });
});

test("dedupe: one row per token, first (best-ranked) pool wins", () => {
  const out = dedupe([row({ address: "SOL", volume24hUsd: 49e6 }), row({ address: "X" }), row({ address: "SOL", volume24hUsd: 9e6 })]);
  assert.deepEqual(out.map((r) => r.address), ["SOL", "X"]);
  assert.equal(out[0].volume24hUsd, 49e6);
});

test("buildList sorts biggest first, dedupes after sorting, and trims to the list size", () => {
  const rows = [
    row({ address: "A", volume24hUsd: 2e6, change24h: 5 }),
    row({ address: "B", volume24hUsd: 9e6, change24h: 300 }),
    row({ address: "A", volume24hUsd: 7e6, change24h: 40 }),
    row({ address: "C", volume24hUsd: 4e6, change24h: 1200, liquidityUsd: 10_000 }), // under the floor
    row({ address: "D", volume24hUsd: 1e6, change24h: 80 }),
  ];
  assert.deepEqual(buildList(rows, "volume").map((r) => `${r.address}:${r.volume24hUsd}`), ["B:9000000", "A:7000000", "D:1000000"]);
  assert.deepEqual(buildList(rows, "gainers").map((r) => `${r.address}:${r.change24h}`), ["B:300", "D:80", "A:40"]);
  const many = Array.from({ length: 20 }, (_, i) => row({ address: `T${i}`, volume24hUsd: 1e6 + i }));
  assert.equal(buildList(many, "volume").length, LIST_SIZE);
});

test("parsePoolList reads names, logos and prices from the included base tokens", () => {
  const raw = {
    data: [
      { attributes: { name: "JUP / SOL", base_token_price_usd: "0.2", price_change_percentage: { h24: "-3.52" }, volume_usd: { h24: "372950.8" }, reserve_in_usd: "1365144.5", pool_created_at: "2024-03-19T03:11:43Z" }, relationships: { base_token: { data: { id: "solana_JUP" } } } },
      { attributes: { name: "ZZZ / SOL", base_token_price_usd: null, price_change_percentage: {}, volume_usd: {}, reserve_in_usd: "1" }, relationships: { base_token: { data: { id: "solana_ZZZ" } } } },
      { attributes: { name: "no base" }, relationships: {} },
    ],
    included: [{ id: "solana_JUP", attributes: { address: "JUPmint", name: "Jupiter", symbol: "JUP", image_url: "https://coin-images.coingecko.com/x.png" } }],
  };
  const rows = parsePoolList(raw);
  assert.equal(rows.length, 2);
  assert.deepEqual([rows[0].address, rows[0].name, rows[0].symbol, rows[0].priceUsd, rows[0].change24h], ["JUPmint", "Jupiter", "JUP", 0.2, -3.52]);
  assert.equal(rows[0].imageUrl, "https://coin-images.coingecko.com/x.png");
  assert.equal(rows[1].address, "ZZZ", "falls back to the pool's token id");
  assert.equal(rows[1].priceUsd, null, "missing numbers stay null");
  assert.equal(rows[1].change24h, null);
  assert.deepEqual(parsePoolList(null), []);
});

test("row chips reuse the scanner's risk lines: brand new and thin/low liquidity", () => {
  assert.deepEqual(rowChips(row({ address: "a" }), NOW), []);
  assert.deepEqual(rowChips(row({ address: "a", poolCreatedAt: new Date(NOW - 2 * DAY).toISOString() }), NOW).map((c) => c.id), ["new"]);
  assert.deepEqual(rowChips(row({ address: "a", liquidityUsd: 120_000 }), NOW).map((c) => `${c.id}:${c.level}`), ["thin:warn"]);
  assert.deepEqual(rowChips(row({ address: "a", liquidityUsd: 20_000 }), NOW).map((c) => `${c.id}:${c.level}`), ["low:bad"]);
});

test("percent changes read clearly", () => {
  assert.equal(pctChange(12.345), "+12.3%");
  assert.equal(pctChange(1357190.68), "+1,357,191%");
  assert.equal(pctChange(-8.06), "−8.1%");
  assert.equal(pctChange(0), "0.0%");
});
