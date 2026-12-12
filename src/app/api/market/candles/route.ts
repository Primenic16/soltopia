import { CoinGeckoError } from "@/lib/coingecko/client";
import { cachedMarkets, cachedOhlc, cachedPrices5m } from "@/lib/market/data";
import { combineByUtcDay } from "@/lib/market/challenges";
import { pricesToCandles, TF_NOTE, TIMEFRAMES, type Timeframe } from "@/lib/market/timeframes";
import type { Candle } from "@/lib/market/candles";

// GET /api/market/candles?id=solana&tf=15m|30m|1h|4h|1d
// Real CoinGecko candles for the pro chart, plus the coin's ticker (price, 24h change, market cap...).
// Cached on the server, so all players share a few upstream calls.

const ID_RE = /^[a-z0-9-]{1,64}$/;
const H = 3_600_000;

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const id = (q.get("id") ?? "").toLowerCase();
  const tf = (q.get("tf") ?? "4h") as Timeframe;
  if (!ID_RE.test(id) || !TIMEFRAMES.includes(tf)) {
    return Response.json({ error: "id must be a CoinGecko coin id and tf one of " + TIMEFRAMES.join(", ") }, { status: 400 });
  }
  try {
    let candles: Candle[];
    let fetchedAt: string;
    let liveLast = false;
    if (tf === "15m" || tf === "1h") {
      const r = await cachedPrices5m(id);
      ({ candles, liveLast } = pricesToCandles(r.prices, tf === "15m" ? H / 4 : H));
      fetchedAt = r.fetchedAt;
    } else if (tf === "30m") {
      ({ candles, fetchedAt } = await cachedOhlc(id, 1));
    } else if (tf === "4h") {
      ({ candles, fetchedAt } = await cachedOhlc(id, 14));
    } else {
      const r = await cachedOhlc(id, 30);
      candles = combineByUtcDay(r.candles, 4 * H);
      fetchedAt = r.fetchedAt;
    }
    // The ticker is a nice-to-have: the chart still works if it fails.
    const tick = await cachedMarkets([id])
      .then((m) => ({ row: m.rows[0] ?? null, at: m.fetchedAt }))
      .catch(() => null);
    return Response.json({ id, tf, source: "CoinGecko", note: TF_NOTE[tf], fetchedAt, liveLast, candles, ticker: tick?.row ?? null, tickerAt: tick?.at ?? null });
  } catch (err) {
    const status = err instanceof CoinGeckoError ? err.status : 500;
    return Response.json({ error: err instanceof CoinGeckoError ? err.message : "Candles unavailable" }, { status: status === 429 ? 429 : 502 });
  }
}
