import { test } from "node:test";
import assert from "node:assert/strict";
import { coinRowsFromMarkets, gainerIds, inOrder, marketChips, newCoinIds, newTokenRows, risers, safeImage, TAB_NOTE, TABS, thin, trendingIds, trendingTokenRows, type MarketRow } from "../src/lib/scanner/market.ts";
import { cleanPoints, coinCard, coinCheck, coinFlags, CHART_POINTS, isCoinId, tokenCard } from "../src/lib/scanner/info.ts";
import { ADVICE_WORDS, holderSplit } from "../src/lib/scanner/scan.ts";
import { pctChange, type ListRow } from "../src/lib/scanner/lists.ts";

const NOW = Date.parse("2026-12-14T09:30:00Z");
const DAY = 86_400_000;
const AT = new Date(NOW).toISOString();

const mk = (id: string, o: Record<string, unknown> = {}) => ({
  id, symbol: id.slice(0, 3), name: id, image: `https://coin-images.coingecko.com/coins/images/1/large/${id}.png`, current_price: 2, market_cap: 1e9, market_cap_rank: 50,
  total_volume: 5e6, price_change_percentage_24h_in_currency: 3, sparkline_in_7d: { price: Array.from({ length: 168 }, (_, i) => 1 + i / 100) }, ...o,
});
const listRow = (o: Partial<ListRow> & { address: string }): ListRow => ({
  name: o.address, symbol: o.address, imageUrl: null, priceUsd: 1, change24h: 10, volume24hUsd: 500_000, liquidityUsd: 400_000,
  poolName: `${o.address} / SOL`, poolCreatedAt: new Date(NOW - 100 * DAY).toISOString(), ...o,
});
const coinRow = (id: string, o: Partial<MarketRow> = {}): MarketRow => ({ ...coinRowsFromMarkets([mk(id)])[0], ...o });

test("thin keeps the first and last point and never adds points", () => {
  const v = Array.from({ length: 168 }, (_, i) => i);
  const t = thin(v, 28);
  assert.equal(t.length, 28);
  assert.equal(t[0], 0);
  assert.equal(t[27], 167);
  assert.deepEqual(thin([1, 2, 3], 28), [1, 2, 3]);
});

test("coin rows: /coins/markets fields, upper-case symbol, thinned sparkline, foreign images dropped", () => {
  const rows = coinRowsFromMarkets([mk("bitcoin"), mk("weird", { image: "https://evil.example/x.png", sparkline_in_7d: null }), { symbol: "no-id" }]);
  assert.equal(rows.length, 2, "a row without an id is skipped");
  assert.equal(rows[0].type, "coin");
  assert.equal(rows[0].symbol, "BIT");
  assert.equal(rows[0].spark!.length, 28);
  assert.equal(rows[0].change24h, 3);
  assert.equal(rows[1].imageUrl, null);
  assert.equal(rows[1].spark, null);
  assert.equal(safeImage("http://assets.coingecko.com/x.png"), null, "https only");
  assert.deepEqual(coinRowsFromMarkets({ error: "x" }), []);
});

test("inOrder puts market rows back in trending/new order and drops ids CoinGecko didn't return", () => {
  const rows = coinRowsFromMarkets([mk("a"), mk("b"), mk("c")]);
  assert.deepEqual(inOrder(rows, ["c", "zzz", "a"]).map((r) => r.id), ["c", "a"]);
});

test("trending and new coin ids", () => {
  assert.deepEqual(trendingIds({ coins: [{ item: { id: "pi-network" } }, { item: {} }, { item: { id: "bitcoin" } }] }), ["pi-network", "bitcoin"]);
  assert.deepEqual(trendingIds(null), []);
  const list = [{ id: "old", activated_at: 100 }, { id: "newest", activated_at: 300 }, { id: "mid", activated_at: 200 }];
  assert.deepEqual(newCoinIds(list, 2), ["newest", "mid"]);
});

test("coin gainers: only real rises with $100k+ volume, biggest first", () => {
  const raw = {
    top_gainers: [
      { id: "small", usd_24h_change: 300, usd_24h_vol: 99_999 },
      { id: "b", usd_24h_change: 20, usd_24h_vol: 2e6 },
      { id: "a", usd_24h_change: 50, usd_24h_vol: 1e6 },
      { id: "flat", usd_24h_change: 0, usd_24h_vol: 1e6 },
    ],
  };
  assert.deepEqual(gainerIds(raw), ["a", "b"]);
  // The price feed can disagree a little with the gainers feed: a coin that is down there is dropped.
  const rows = [coinRow("x", { change24h: -1.9 }), coinRow("y", { change24h: 12 }), coinRow("z", { change24h: 30 }), coinRow("q", { change24h: 40, volume24hUsd: 10 })];
  assert.deepEqual(risers(rows).map((r) => r.id), ["z", "y"]);
});

test("token tabs: trending keeps CoinGecko's order but applies the floor and dedupe; new rows are marked new", () => {
  const rows = [listRow({ address: "T1" }), listRow({ address: "TINY", liquidityUsd: 10_000 }), listRow({ address: "T2" }), listRow({ address: "T1", volume24hUsd: 1 })];
  const tr = trendingTokenRows(rows);
  assert.deepEqual(tr.map((r) => r.id), ["T1", "T2"]);
  assert.equal(tr[0].volume24hUsd, 500_000, "first pool wins");
  assert.equal(tr[0].type, "token");
  const nw = newTokenRows(rows);
  assert.ok(nw.every((r) => r.isNew));
  assert.deepEqual(nw.map((r) => r.id), ["T1", "T2"]);
});

test("market chips: brand new and thin pools", () => {
  const young = { ...newTokenRows([listRow({ address: "Y", liquidityUsd: 100_000, poolCreatedAt: new Date(NOW - 2 * DAY).toISOString() })])[0], isNew: false };
  assert.deepEqual(marketChips(young, NOW).map((c) => c.id), ["new", "thin"]);
  const coin = coinRow("c", { isNew: true });
  assert.deepEqual(marketChips(coin, NOW).map((c) => c.label), ["Brand new"], "coins have no pool chips");
  assert.deepEqual(marketChips(coinRow("d"), NOW), []);
});

test("every tab has a plain-words note for coins and tokens", () => {
  for (const k of ["coins", "tokens"] as const) for (const t of TABS) assert.ok(TAB_NOTE[k][t.id].length > 10, `${k}/${t.id}`);
  assert.deepEqual(TABS.map((t) => t.label), ["Top", "Trending", "Gainers", "Most traded", "New"]);
});

test("pctChange: near-zero shows 0.0% with no sign", () => {
  assert.equal(pctChange(-0.01), "0.0%");
  assert.equal(pctChange(0.04), "0.0%");
  assert.equal(pctChange(-2.94), "−2.9%");
  assert.equal(pctChange(1234), "+1,234%");
});

test("coin card: price, 24h, rank, chart points; market cap 0 becomes not available; unknown id is null", () => {
  const ep = { main: "/coins/markets?ids=bitcoin", chart: "/coins/bitcoin/market_chart?days=7" };
  const prices = Array.from({ length: 300 }, (_, i) => [NOW - (300 - i) * 3_600_000, 100 + i]);
  const c = coinCard("bitcoin", [mk("bitcoin", { market_cap: 0, high_24h: 110, low_24h: 90, fully_diluted_valuation: null })], { prices: [...prices, [NOW, -5], ["x", 1]] }, "7d", ep, AT)!;
  assert.equal(c.type, "coin");
  assert.equal(c.priceUsd, 2);
  assert.equal(c.marketCapUsd, null);
  assert.equal(c.fdvUsd, null);
  assert.equal(c.rank, 50);
  assert.equal(c.high24hUsd, 110);
  assert.equal(c.chart!.points.length, CHART_POINTS);
  assert.ok(c.chart!.points.every((p) => p[1] > 0), "bad points are dropped");
  assert.equal(coinCard("nope", [mk("bitcoin")], {}, "7d", ep, AT), null);
  assert.equal(coinCard("bitcoin", [mk("bitcoin")], {}, "7d", ep, AT)!.chart, null, "no chart is not a made-up chart");
  assert.deepEqual(cleanPoints([[2, 5], [1, 4]]), [[1, 4], [2, 5]], "oldest first");
  assert.ok(isCoinId("bitcoin") && isCoinId("usd-coin") && !isCoinId("../x") && !isCoinId("BTC"));
});

test("token card: onchain fields, 24h change only from its own deepest pool", () => {
  const raw = { data: { attributes: { address: "JUP1", name: "Jupiter", symbol: "JUP", image_url: "https://assets.geckoterminal.com/x.png", price_usd: "0.2015", market_cap_usd: null, fdv_usd: "1400000000", total_reserve_in_usd: "2900000", volume_usd: { h24: "1600000" } } } };
  const candles = [{ t: NOW - DAY, c: 0.21 }, { t: NOW, c: 0.2 }];
  const ep = { main: "/onchain/networks/solana/tokens/JUP1", chart: "/onchain/…/ohlcv/hour" };
  const t = tokenCard("solana", "JUP1", raw, { name: "JUP / SOL", change24h: -3.3 }, candles, "1d", ep, AT);
  assert.equal(t.priceUsd, 0.2015);
  assert.equal(t.marketCapUsd, null);
  assert.equal(t.fdvUsd, 1.4e9);
  assert.equal(t.liquidityUsd, 2.9e6);
  assert.equal(t.change24h, -3.3);
  assert.match(t.changeNote, /JUP \/ SOL/);
  assert.equal(t.chart!.points.length, 2);
  const bare = tokenCard("solana", "JUP1", raw, null, [], "1d", ep, AT);
  assert.equal(bare.change24h, null);
  assert.equal(bare.chart, null);
});

const btc = {
  id: "bitcoin", symbol: "btc", name: "Bitcoin", market_cap_rank: 1, categories: ["Layer 1 (L1)", "", "Proof of Work (PoW)"], genesis_date: "2009-01-03",
  links: { homepage: ["http://bitcoin.org", "https://bitcoin.org", ""] }, platforms: { "": "" },
  market_data: {
    circulating_supply: 20_120_000, total_supply: 20_120_000, max_supply: 21_000_000, max_supply_infinite: false,
    ath: { usd: 126_080 }, ath_date: { usd: "2025-10-06T00:00:00Z" }, ath_change_percentage: { usd: -62.9 },
    market_cap: { usd: 942e9 }, total_volume: { usd: 19e9 },
  },
};
const tickers = { tickers: [{ market: { identifier: "binance" } }, { market: { identifier: "binance" } }, { market: { identifier: "kraken" } }] };

test("coin Full check: supply, all-time high, trading vs size, exchanges, categories", () => {
  const r = coinCheck("bitcoin", btc, tickers, { coin: "/coins/bitcoin", tickers: "/coins/bitcoin/tickers" }, AT)!;
  assert.equal(r.symbol, "BTC");
  assert.equal(r.max, 21_000_000);
  assert.equal(r.athUsd, 126_080);
  assert.equal(r.athChangePct, -62.9);
  assert.ok(Math.abs(r.volToMcapPct! - (19e9 / 942e9) * 100) < 1e-9);
  assert.equal(r.exchanges, 2, "unique exchanges, not markets");
  assert.equal(r.markets, 3);
  assert.deepEqual(r.categories, ["Layer 1 (L1)", "Proof of Work (PoW)"]);
  assert.equal(r.homepage, "https://bitcoin.org", "https links only");
  assert.equal(r.solanaAddress, null);
  assert.deepEqual(r.flags.map((f) => [f.id, f.level]), [["supply", "good"], ["freeze", "unknown"], ["rank", "good"], ["ath", "warn"], ["trading", "good"], ["exchanges", "bad"]]);
  assert.equal(coinCheck("x", { error: "not found" }, tickers, { coin: "", tickers: "" }, AT), null);
  const empty = coinCheck("y", { id: "y", market_data: { market_cap: { usd: 0 } } }, {}, { coin: "", tickers: "" }, AT)!;
  assert.equal(empty.volToMcapPct, null, "no market cap, no ratio");
  assert.equal(empty.exchanges, null);
  assert.ok(empty.flags.filter((f) => f.id !== "freeze").every((f) => f.level === "unknown"), "missing data says not available");
});

test("coin flags: each line's levels", () => {
  type In = Parameters<typeof coinFlags>[0];
  const base: In = { rank: 50, max: 1, maxInfinite: false, athChangePct: -10, volToMcapPct: 5, exchanges: 20, solanaAddress: null };
  const lvl = (o: Partial<In>, id: string) => coinFlags({ ...base, ...o }).find((f) => f.id === id)!.level;
  assert.equal(lvl({ max: null, maxInfinite: true }, "supply"), "warn");
  assert.equal(lvl({ rank: 500 }, "rank"), "warn");
  assert.equal(lvl({ rank: 5000 }, "rank"), "bad");
  assert.equal(lvl({ athChangePct: -95 }, "ath"), "bad");
  assert.equal(lvl({ athChangePct: -60 }, "ath"), "warn");
  assert.equal(lvl({ volToMcapPct: 0.1 }, "trading"), "warn");
  assert.equal(lvl({ volToMcapPct: 80 }, "trading"), "warn");
  assert.equal(lvl({ exchanges: 5 }, "exchanges"), "warn");
  assert.equal(lvl({ exchanges: 1 }, "exchanges"), "bad");
  assert.match(coinFlags({ ...base, solanaAddress: "So11" }).find((f) => f.id === "freeze")!.detail, /Solana address/);
});

test("coin flags never give advice", () => {
  const cases = [
    { rank: 1, max: 21e6, maxInfinite: false, athChangePct: -5, volToMcapPct: 2, exchanges: 80, solanaAddress: null },
    { rank: 4000, max: null, maxInfinite: true, athChangePct: -99, volToMcapPct: 120, exchanges: 1, solanaAddress: "So11" },
    { rank: null, max: null, maxInfinite: false, athChangePct: null, volToMcapPct: null, exchanges: null, solanaAddress: null },
  ];
  for (const c of cases) for (const f of coinFlags(c)) assert.doesNotMatch(`${f.title} ${f.detail}`, ADVICE_WORDS, f.id);
});

test("holder split: CoinGecko buckets in order with readable labels", () => {
  assert.deepEqual(holderSplit({ rest: "23.2", "21_40": 5.6, top_10: "64.7", "11_20": 6.5, junk: 1, bad: "x" }), [
    { label: "Top 10 wallets", pct: 64.7 },
    { label: "Wallets 11–20", pct: 6.5 },
    { label: "Wallets 21–40", pct: 5.6 },
    { label: "Everyone else", pct: 23.2 },
  ]);
  assert.deepEqual(holderSplit({}), []);
});
