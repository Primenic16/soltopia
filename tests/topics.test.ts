// World 2 and 6 topic builders: answers come from the data; unclear data is skipped.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildCategorySize,
  buildExchangeCheck,
  buildHypeCheck,
  buildNetworkCheck,
  buildTickerCheck,
  buildTokenAddress,
  isEvmAddress,
  isSolanaAddress,
  type CoinPlatforms,
} from "../src/lib/market/topics.ts";

const T = "2026-12-09T10:00:00Z";
// Shapes match CoinGecko responses read on 2026-12-09.
const usdc = (): CoinPlatforms => ({
  id: "usd-coin",
  name: "USDC",
  symbol: "usdc",
  platforms: {
    ethereum: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
    base: "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913",
    "polygon-pos": "0x3c499c542cef5e3811e1192ce70d8cc03d5c3359",
    "arbitrum-one": "0xaf88d065e77c8cc2239327c5edb3a432268e5831",
    solana: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  },
});
const label = (q: { choices?: { id: string; label: string }[]; answer: string | number }) => q.choices!.find((c) => c.id === q.answer)!.label;

test("address formats", () => {
  assert.ok(isEvmAddress(usdc().platforms.ethereum));
  assert.ok(isSolanaAddress(usdc().platforms.solana));
  assert.ok(!isSolanaAddress(usdc().platforms.ethereum));
});

test("network check: the Solana address is the answer; counts networks", () => {
  const qs = buildNetworkCheck(usdc(), T);
  const by = Object.fromEntries(qs.map((q) => [q.id, q]));
  assert.equal(by["net-which-solana"].answer, "solana");
  assert.match(label(by["net-which-solana"] as never), /^EPjFWd…/);
  assert.equal(by["net-0x-family"].answer, "evm");
  assert.equal(by["net-count"].answer, "few", "5 networks");
  assert.equal((by["net-count"] as { table: { rows: unknown[] } }).table.rows.length, 5, "every network listed");
  for (const q of qs) assert.equal(q.data?.endpoint, "/coins/usd-coin");
});

test("network check: no Solana address, no Solana question", () => {
  const c = usdc();
  delete c.platforms.solana;
  assert.ok(!buildNetworkCheck(c, T).some((q) => q.id === "net-which-solana"));
});

test("token address: different per network, Solana for a base58 address, real one among look-alikes", () => {
  const qs = buildTokenAddress(usdc(), T);
  const by = Object.fromEntries(qs.map((q) => [q.id, q]));
  assert.equal(by["addr-different"].answer, "different");
  assert.equal(by["addr-pick-network"].answer, "solana");
  const look = by["addr-lookalike"] as { choices: { id: string; label: string }[]; answer: string };
  assert.equal(look.answer, "real");
  assert.equal(label(look as never), "0xa0b869…06eb48");
  assert.equal(new Set(look.choices.map((c) => c.label)).size, 3, "three distinct options");
  for (const c of look.choices.filter((c) => c.id !== "real")) assert.notEqual(c.label, "0xa0b869…06eb48");
});

test("exchange check: most volume, oldest, and custody", () => {
  const rows = [
    { id: "gdax", name: "Coinbase Exchange", year_established: 2012, trade_volume_24h_btc: 36904 },
    { id: "okex", name: "OKX", year_established: 2017, trade_volume_24h_btc: 29475 },
    { id: "kraken", name: "Kraken", year_established: 2011, trade_volume_24h_btc: 27078 },
    { id: "binance", name: "Binance", year_established: 2017, trade_volume_24h_btc: 146585 },
    { id: "gate", name: "Gate", year_established: 2013, trade_volume_24h_btc: 34246 },
    { id: "bitget", name: "Bitget", year_established: 2018, trade_volume_24h_btc: 19787 },
    { id: "bitstamp", name: "Bitstamp", year_established: 2011, trade_volume_24h_btc: 5210 },
  ];
  const qs = buildExchangeCheck(rows, T, "2026-12-09");
  const ids = qs.map((q) => q.id);
  assert.ok(ids.includes("ex-custody"));
  const vol = qs.find((q) => q.id === "ex-volume");
  if (vol) {
    const picked = (vol as { choices: { id: string }[] }).choices.map((c) => rows.find((r) => r.id === c.id)!);
    const max = picked.reduce((a, b) => (b.trade_volume_24h_btc > a.trade_volume_24h_btc ? b : a));
    assert.equal(vol.answer, max.id);
  }
  assert.deepEqual(buildExchangeCheck(rows.slice(0, 2), T, "2026-12-09"), [], "too few exchanges: no questions");
});

test("ticker check: shared ticker, the biggest real coin, check the address", () => {
  const results = [
    { id: "pepe", name: "Pepe", symbol: "PEPE", market_cap_rank: 47 },
    { id: "ape-and-pepe", name: "Ape and Pepe", symbol: "APEPE", market_cap_rank: 112 },
    { id: "pepecoin-network", name: "Pepecoin", symbol: "PEP", market_cap_rank: 1265 },
    { id: "based-pepe", name: "Based Pepe", symbol: "PEPE", market_cap_rank: 2325 },
  ];
  const by = Object.fromEntries(buildTickerCheck("pepe", results, T).map((q) => [q.id, q]));
  assert.equal(by["tick-count"].answer, "more");
  assert.equal(by["tick-original"].answer, "pepe");
  assert.equal(by["tick-safe"].answer, "address");
  for (const id of ["tick-count", "tick-original"]) assert.ok((by[id] as { table?: unknown }).table, id + " shows the search results");
  const rowsShown = (by["tick-count"] as { table: { rows: { cells: string[] }[] } }).table.rows;
  assert.equal(rowsShown.filter((r) => r.cells[1] === "PEPE").length, 2, "both PEPE tickers are visible");
  assert.equal(buildTickerCheck("pepe", [], T).length, 0);
});

test("hype check: distance from peak, count far below, biggest 7-day move", () => {
  const rows = [
    { id: "official-trump", name: "Official Trump", market_cap: 9e9, ath_change_percentage: -99.0, price_change_percentage_7d_in_currency: -8.36 },
    { id: "pudgy-penguins", name: "Pudgy Penguins", market_cap: 8e9, ath_change_percentage: -95.2, price_change_percentage_7d_in_currency: -24.4 },
    { id: "bonk", name: "Bonk", market_cap: 7e9, ath_change_percentage: -96.8, price_change_percentage_7d_in_currency: -12.3 },
    { id: "useless-3", name: "Useless Coin", market_cap: 6e9, ath_change_percentage: -79.9, price_change_percentage_7d_in_currency: -4.2 },
  ];
  const by = Object.fromEntries(buildHypeCheck(rows, "Solana meme", "solana-meme-coins", T).map((q) => [q.id, q]));
  assert.equal(by["hype-ath"].answer, "far");
  assert.equal(by["hype-far-count"].answer, "4");
  assert.equal(by["hype-7d"].answer, "pudgy-penguins");
  for (const q of Object.values(by)) assert.ok((q as { table?: unknown }).table, q.id + " shows its data");
});

test("hype check: a value right at a bucket edge is skipped, not guessed", () => {
  const rows = [
    { id: "a", name: "A", market_cap: 3, ath_change_percentage: -74.5, price_change_percentage_7d_in_currency: 1 },
    { id: "b", name: "B", market_cap: 2, ath_change_percentage: -10, price_change_percentage_7d_in_currency: 1 },
    { id: "c", name: "C", market_cap: 1, ath_change_percentage: -10, price_change_percentage_7d_in_currency: 1 },
  ];
  assert.ok(!buildHypeCheck(rows, "meme", "meme-token", T).some((q) => q.id === "hype-ath"));
});

test("category size: bigger category and share bucket from real-shaped numbers", () => {
  const cats = [
    { id: "stablecoins", name: "Stablecoins", market_cap: 278.02e9, volume_24h: 58.67e9 },
    { id: "decentralized-finance-defi", name: "Decentralized Finance (DeFi)", market_cap: 48.2e9, volume_24h: 3.87e9 },
    { id: "decentralized-exchange", name: "Decentralized Exchange (DEX)", market_cap: 23.18e9, volume_24h: 1.63e9 },
    { id: "meme-token", name: "Meme", market_cap: 17.67e9, volume_24h: 1.17e9 },
    { id: "non-fungible-tokens-nft", name: "NFT", market_cap: 3.0e9, volume_24h: 0.38e9 },
    { id: "solana-meme-coins", name: "Solana Meme", market_cap: 1.66e9, volume_24h: 0.27e9 },
  ];
  const qs = buildCategorySize(cats, "ecosystem", T);
  const by = Object.fromEntries(qs.map((q) => [q.id, q]));
  assert.equal(by["cat-bigger-0"].answer, "stablecoins");
  assert.ok((by["cat-bigger-0"] as { table?: unknown }).table, "category sizes shown");
  assert.equal(by["cat-bigger-1"].answer, "decentralized-exchange");
  assert.equal(by["cat-share"], undefined, "1.66 / 17.67 = 9.4% sits too close to the 10% edge: skipped");
  const clear = cats.map((c) => (c.id === "solana-meme-coins" ? { ...c, market_cap: 0.9e9 } : c));
  assert.equal(buildCategorySize(clear, "ecosystem", T).find((q) => q.id === "cat-share")?.answer, "small", "0.9 / 17.67 = 5.1%");
  assert.deepEqual(buildCategorySize(cats, "nope", T), []);
});
