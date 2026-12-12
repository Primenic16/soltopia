// "CoinGecko powers the island" (small version): weather thresholds, stalls and source labels.
// The rows below are test fixtures, not market data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { marketWeather, weatherLine } from "../src/lib/market/weather.ts";
import { sourceLabel, sourceText } from "../src/lib/market/source.ts";
import { buildStalls, safeCoinImage } from "../src/lib/market/billboard.ts";
import { FEATURED_COINS, preferFeatured } from "../src/lib/market/featured.ts";

test("weather: ≥ +1% sun, ≤ −1% rain, clouds in between, nothing without data", () => {
  assert.equal(marketWeather(1), "sunny");
  assert.equal(marketWeather(4.2), "sunny");
  assert.equal(marketWeather(0.99), "cloudy");
  assert.equal(marketWeather(0), "cloudy");
  assert.equal(marketWeather(-0.99), "cloudy");
  assert.equal(marketWeather(-1), "rainy");
  assert.equal(marketWeather(-7), "rainy");
  for (const v of [null, undefined, Number.NaN, Infinity]) assert.equal(marketWeather(v), null);
});

test("weather: Arnold describes the last 24 hours, never forecasts or tips", () => {
  assert.equal(weatherLine(2.3), "The whole crypto market is up 2.3% in the last 24 hours, so it's sunny on Soltopia.");
  assert.equal(weatherLine(-0.9), "The whole crypto market is down 0.9% in the last 24 hours, so it's cloudy on Soltopia.");
  assert.equal(weatherLine(-3.04), "The whole crypto market is down 3.0% in the last 24 hours, so it's raining on Soltopia.");
  assert.match(weatherLine(0.01)!, /about flat/);
  assert.equal(weatherLine(null), null);
  for (const c of [-12, -1, 0, 0.5, 1, 9]) assert.doesNotMatch(weatherLine(c)!, /\b(buy|sell|will|tomorrow|expect|should)\b/i);
});

test("source labels name the CoinGecko dataset", () => {
  assert.equal(sourceLabel("/coins/markets"), "Coins markets");
  assert.equal(sourceLabel("/coins/markets?category=solana-ecosystem"), "Coins markets");
  assert.equal(sourceLabel("/global"), "Global market data");
  assert.equal(sourceLabel("/coins/{id}/ohlc"), "Coin OHLC candles");
  assert.equal(sourceLabel("/coins/solana/market_chart"), "Coin market chart");
  assert.equal(sourceLabel("/search/trending"), "Trending search");
  assert.equal(sourceLabel("/onchain/networks/solana/trending_pools"), "GeckoTerminal onchain pools");
  assert.equal(sourceLabel("/something/new"), "/something/new");
  const t = Date.parse("2026-12-12T10:00:00Z");
  assert.equal(sourceText("/coins/markets", "2026-12-12T09:57:00Z", t), "Live from CoinGecko · Coins markets · updated 3 min ago");
  assert.equal(sourceText("/global", "2026-12-12T10:00:00Z", t), "Live from CoinGecko · Global market data · updated just now");
  assert.equal(sourceText("/global", "not a date", t), "Live from CoinGecko · Global market data");
});

test("stalls: the featured coins in the owner's order, broken rows dropped, only CoinGecko images", () => {
  const r = (id: string, rank: number, price: number, chg: number | null, image = `https://coin-images.coingecko.com/coins/images/1/large/${id}.png`) => ({ id, symbol: id.slice(0, 3), name: id, image, current_price: price, market_cap: price * 1e9, price_change_percentage_24h: chg, market_cap_rank: rank });
  const rows = [r("ethereum", 2, 3000, -3), r("bitcoin", 1, 50000, 1.5), r("solana", 7, Number.NaN, 1), r("tether", 3, 0.9998, 0.01), r("hyperliquid", 10, 60, 0.01, "https://evil.example/x.png"), r("binancecoin", 5, 450, 2)];
  const s = buildStalls(rows, FEATURED_COINS);
  assert.deepEqual(s.map((x) => x.id), ["bitcoin", "ethereum", "binancecoin", "hyperliquid"]); // no tether; broken SOL row left out
  assert.equal(s[0].dir, "up");
  assert.equal(s[1].dir, "down");
  assert.equal(s[3].dir, "flat");
  assert.match(s[0].image!, /\/small\//);
  assert.equal(s[3].image, null);
  assert.equal(safeCoinImage("http://coin-images.coingecko.com/a.png"), null);
  assert.equal(safeCoinImage("https://coingecko.com.evil.io/a.png"), null);
});

test("featured coins: BTC, SOL, ETH, BNB, HYPE, preferred wherever a coin is picked", () => {
  assert.deepEqual([...FEATURED_COINS], ["bitcoin", "solana", "ethereum", "binancecoin", "hyperliquid"]);
  const xs = [{ id: "ripple" }, { id: "solana" }, { id: "dogecoin" }, { id: "hyperliquid" }];
  assert.deepEqual(preferFeatured(xs).map((x) => x.id), ["solana", "hyperliquid"]);
  assert.deepEqual(preferFeatured([{ id: "pepe" }]).map((x) => x.id), ["pepe"]); // none featured: keep them all
});
