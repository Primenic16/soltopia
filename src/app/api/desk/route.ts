import { CoinGeckoError } from "@/lib/coingecko/client";
import { cachedDesk } from "@/lib/market/data";

// GET /api/desk → today's Arnold's Desk (UTC day): one real market story and
// one question, the same for every player. If no story is fair today, we say so.
export async function GET() {
  const day = new Date().toISOString().slice(0, 10);
  try {
    const desk = await cachedDesk(day);
    if (!desk) return Response.json({ error: "Today's numbers didn't give a clear question. Arnold will be back tomorrow." }, { status: 503 });
    return Response.json({ source: "CoinGecko", ...desk });
  } catch (err) {
    const status = err instanceof CoinGeckoError ? err.status : 500;
    return Response.json({ error: err instanceof CoinGeckoError ? err.message : "Live market data is unavailable right now." }, { status: status === 429 ? 429 : 502 });
  }
}
