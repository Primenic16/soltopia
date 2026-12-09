import { CoinGeckoError } from "@/lib/coingecko/client";
import { coinGeckoPlan } from "@/lib/coingecko/config";
import { buildCandleReader, buildMarketPulse, buildTrendSpotter, combineByUtcDay, type TrendSeries } from "@/lib/market/challenges";
import { cachedMarkets, cachedOhlc } from "@/lib/market/data";
import { BASICS_COINS, buildCoinRanking, buildStablecoinPeg, buildSupplyCheck } from "@/lib/market/basics";
import { buildGlobalMarket, buildMovingAverage, buildPercentChange, buildRangeFinder, buildVolatilityCheck, type DailySeries } from "@/lib/market/daily";
import { dailyCandlesBefore } from "@/lib/market/rival";
import { cachedGlobal } from "@/lib/market/data";
import { LIVE_CHALLENGE_IDS, type LiveChallengeId, type QuestionStep } from "@/lib/lesson/types";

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

async function build(id: LiveChallengeId): Promise<QuestionStep[]> {
  switch (id) {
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
  const id = new URL(request.url).searchParams.get("id") as LiveChallengeId | null;
  if (!id || !IDS.includes(id)) {
    return Response.json({ error: `id must be one of ${IDS.join(", ")}` }, { status: 400 });
  }
  try {
    const steps = await build(id);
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
