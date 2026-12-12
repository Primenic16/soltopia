// "CoinGecko powers the island" (small version): weather thresholds, stalls and source labels.
// The rows below are test fixtures, not market data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { marketWeather, weatherLine } from "../src/lib/market/weather.ts";
import { sourceLabel, sourceText } from "../src/lib/market/source.ts";
import { buildStalls, safeCoinImage } from "../src/lib/market/billboard.ts";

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

test("stalls: top coins by rank, broken rows dropped, only CoinGecko images", () => {
  const r = (id: string, rank: number, price: number, chg: number | null, image = `https://coin-images.coingecko.com/coins/images/1/large/${id}.png`) => ({ id, symbol: id.slice(0, 3), name: id, image, current_price: price, market_cap: price * 1e9, price_change_percentage_24h: chg, market_cap_rank: rank });
  const s = buildStalls([r("c", 3, 2, -3), r("a", 1, 50000, 1.5), r("bad", 2, Number.NaN, 1), r("t", 4, 0.9998, 0.01), r("x", 5, 1, 1, "https://evil.example/x.png")]);
  assert.deepEqual(s.map((x) => x.id), ["a", "c", "t", "x"]);
  assert.equal(s[0].dir, "up");
  assert.equal(s[1].dir, "down");
  assert.equal(s[2].dir, "flat");
  assert.match(s[0].image!, /\/small\//);
  assert.equal(s[3].image, null);
  assert.equal(safeCoinImage("http://coin-images.coingecko.com/a.png"), null);
  assert.equal(safeCoinImage("https://coingecko.com.evil.io/a.png"), null);
  assert.equal(buildStalls([r("a", 1, 1, 1), r("b", 2, 1, 1), r("c", 3, 1, 1)], 2).length, 2);
});
