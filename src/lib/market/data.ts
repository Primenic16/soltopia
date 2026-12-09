import "server-only";
// Cached CoinGecko reads. All players share one upstream call per cache window,
// which keeps us far under the rate limit (keyless: about 5 calls a minute).
import { cacheLife } from "next/cache";
import { getMarkets, getOhlcRows, type OhlcDays } from "@/lib/coingecko/client";
import { toCandles } from "./candles";

export async function cachedOhlc(id: string, days: OhlcDays) {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  const candles = toCandles(await getOhlcRows(id, days));
  return { candles, fetchedAt: new Date().toISOString() };
}

export async function cachedMarkets(ids: string[]) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 120, expire: 600 });
  const rows = await getMarkets(ids);
  return { rows, fetchedAt: new Date().toISOString() };
}
