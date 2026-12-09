import { CoinGeckoError } from "@/lib/coingecko/client";
import { cachedOhlc } from "@/lib/market/data";

// GET /api/market/ohlc?id=solana&days=1|7|14|30
// Real CoinGecko candles for charts, cached on the server for 15 minutes.

const ID_RE = /^[a-z0-9-]{1,64}$/;
const DAYS = [1, 7, 14, 30] as const;

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const id = (q.get("id") ?? "solana").toLowerCase();
  const days = Number(q.get("days") ?? 7) as (typeof DAYS)[number];
  if (!ID_RE.test(id) || !DAYS.includes(days)) {
    return Response.json({ error: "id must be a CoinGecko coin id and days one of 1, 7, 14, 30" }, { status: 400 });
  }
  try {
    const { candles, fetchedAt } = await cachedOhlc(id, days);
    return Response.json({ id, days, source: "CoinGecko", endpoint: "/coins/{id}/ohlc", fetchedAt, candles });
  } catch (err) {
    const status = err instanceof CoinGeckoError ? err.status : 500;
    return Response.json({ error: err instanceof CoinGeckoError ? err.message : "Candles unavailable" }, { status: status === 429 ? 429 : 502 });
  }
}
