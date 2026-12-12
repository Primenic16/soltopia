import { CoinGeckoError } from "@/lib/coingecko/client";
import { coinGeckoPlan } from "@/lib/coingecko/config";
import { buildCandleReader, buildMarketPulse, buildTrendSpotter, combineByUtcDay, type TrendSeries } from "@/lib/market/challenges";
import { cachedMarkets, cachedOhlc } from "@/lib/market/data";
import { BASICS_COINS, buildCoinRanking, buildPriceOrCap, buildStablecoinPeg, buildSupplyCheck } from "@/lib/market/basics";
import { buildGlobalMarket, buildMovingAverage, buildPercentChange, buildRangeFinder, buildVolatilityCheck, type DailySeries } from "@/lib/market/daily";
import { dailyCandlesBefore } from "@/lib/market/rival";
import { cachedCategories, cachedCategoryMarkets, cachedExchanges, cachedGlobal, cachedPlatforms, cachedSearch, cachedSolPools, cachedTrendingPools } from "@/lib/market/data";
import { buildOnchainActivity, buildPoolCheck } from "@/lib/market/onchain";
import { buildCategorySize, buildExchangeCheck, buildHypeCheck, buildNetworkCheck, buildTickerCheck, buildTokenAddress } from "@/lib/market/topics";
import { LIVE_CHALLENGE_IDS, LIVE_FOCUS, type LiveChallengeId, type QuestionStep } from "@/lib/lesson/types";

// GET /api/challenge?id=<one of LIVE_CHALLENGE_IDS>
// Builds the real-data "Conquer" questions on the server from cached CoinGecko
// data. If CoinGecko can't be reached we return an error: we never fill in
// made-up numbers. (Answers travel with the questions; fine for a practice
// game with no money involved.)

const COINS = [
  { id: "solana", name: "Solana" },
  { id: "bitcoin", name: "Bitcoin" },
  { id: "ethereum", name: "Ethereum" },
];
const FOUR_HOURS = 4 * 3600 * 1000;

const CATEGORY_NAME: Record<string, string> = { "meme-token": "meme", "solana-meme-coins": "Solana meme" };

async function build(id: LiveChallengeId, focus: string): Promise<QuestionStep[]> {
  switch (id) {
    case "network-check":
    case "token-address": {
      const { coin, fetchedAt } = await cachedPlatforms(focus);
      return (id === "network-check" ? buildNetworkCheck : buildTokenAddress)(coin, fetchedAt);
    }
    case "exchange-check": {
      const { rows, fetchedAt } = await cachedExchanges();
      const all = buildExchangeCheck(rows, fetchedAt, new Date().toISOString().slice(0, 10));
      // Exchanges lesson: volume and track record. Custody lesson: who holds the keys.
      const keep = focus === "custody" ? ["ex-custody", "ex-oldest"] : ["ex-volume", "ex-oldest"];
      return all.filter((q) => keep.includes(q.id));
    }
    case "ticker-check": {
      const { results, fetchedAt } = await cachedSearch(focus);
      return buildTickerCheck(focus, results, fetchedAt);
    }
    case "hype-check": {
      const { rows, fetchedAt } = await cachedCategoryMarkets(focus);
      return buildHypeCheck(rows, CATEGORY_NAME[focus] ?? focus, focus, fetchedAt);
    }
    case "pool-check": {
      const { pools, fetchedAt } = await cachedSolPools();
      return buildPoolCheck(pools, fetchedAt);
    }
    case "onchain-activity": {
      const { pools, fetchedAt } = await cachedTrendingPools();
      return buildOnchainActivity(pools, fetchedAt);
    }
    case "category-size": {
      const { rows, fetchedAt } = await cachedCategories();
      return buildCategorySize(rows, focus, fetchedAt);
    }
    case "market-pulse": {
      const { rows, fetchedAt } = await cachedMarkets(COINS.map((c) => c.id));
      return buildMarketPulse(rows, fetchedAt);
    }
    case "candle-reader": {
      const { candles, fetchedAt } = await cachedOhlc("solana", 1);
      return buildCandleReader(candles, "solana", "Solana", fetchedAt, "30-minute");
    }
    case "trend-spotter": {
      const series: TrendSeries[] = [];
      for (const c of COINS) {
        try {
          const { candles, fetchedAt } = await cachedOhlc(c.id, 30);
          series.push({ coin: c.id, coinName: c.name, candles: combineByUtcDay(candles, FOUR_HOURS), fetchedAt });
        } catch (err) {
          if (series.length === 0 && c === COINS[COINS.length - 1]) throw err;
        }
      }
      return buildTrendSpotter(series);
    }
    case "price-or-cap": {
      const { rows, fetchedAt } = await cachedMarkets(BASICS_COINS);
      return buildPriceOrCap(rows, fetchedAt);
    }
    case "coin-ranking":
    case "supply-check":
    case "stablecoin-peg": {
      const { rows, fetchedAt } = await cachedMarkets(BASICS_COINS);
      const build = id === "coin-ranking" ? buildCoinRanking : id === "supply-check" ? buildSupplyCheck : buildStablecoinPeg;
      return build(rows, fetchedAt);
    }
    case "range-finder":
    case "moving-average":
    case "volatility-check":
    case "percent-change": {
      const series = await dailySeries();
      const build = { "range-finder": buildRangeFinder, "moving-average": buildMovingAverage, "volatility-check": buildVolatilityCheck, "percent-change": buildPercentChange }[id];
      return build(series);
    }
    case "global-market": {
      const { global, fetchedAt } = await cachedGlobal();
      return buildGlobalMarket(global, fetchedAt);
    }
  }
}

/** Complete UTC daily candles (before today) for SOL, BTC and ETH, from the cached 4-hour data. */
async function dailySeries(): Promise<DailySeries[]> {
  const today = new Date().toISOString().slice(0, 10);
  const out: DailySeries[] = [];
  for (const c of COINS) {
    try {
      const { candles, fetchedAt } = await cachedOhlc(c.id, 30);
      out.push({ coin: c.id, coinName: c.name, days: dailyCandlesBefore(candles, today, 21), fetchedAt });
    } catch (err) {
      if (out.length === 0 && c === COINS[COINS.length - 1]) throw err;
    }
  }
  return out;
}

const IDS: readonly LiveChallengeId[] = LIVE_CHALLENGE_IDS;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const id = params.get("id") as LiveChallengeId | null;
  if (!id || !IDS.includes(id)) {
    return Response.json({ error: `id must be one of ${IDS.join(", ")}` }, { status: 400 });
  }
  // Only allow-listed focus values reach CoinGecko.
  const options = LIVE_FOCUS[id];
  const asked = params.get("focus");
  if (asked && !options?.includes(asked)) {
    return Response.json({ error: `focus must be one of ${options?.join(", ") ?? "(none)"}` }, { status: 400 });
  }
  const focus = asked ?? options?.[0] ?? "";
  try {
    const steps = await build(id, focus);
    if (steps.length === 0) {
      return Response.json({ error: "Today's data gave no clear question. Try again in a few minutes." }, { status: 503 });
    }
    return Response.json({ id, plan: coinGeckoPlan(), source: "CoinGecko", steps });
  } catch (err) {
    const status = err instanceof CoinGeckoError ? err.status : 500;
    const message = err instanceof CoinGeckoError ? err.message : "Live market data is unavailable right now.";
    return Response.json({ error: message }, { status: status === 429 ? 429 : 502 });
  }
}
