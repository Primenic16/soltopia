import { CoinGeckoError } from "@/lib/coingecko/client";
import { cachedRival } from "@/lib/market/data";

// GET /api/rival → today's Daily Rival (UTC day), the same for every player.
// Real CoinGecko data only; if it can't be fetched we say so (no stand-in data).
export async function GET() {
  const day = new Date().toISOString().slice(0, 10);
  try {
    const rival = await cachedRival(day);
    if (rival.steps.length < 3) {
      return Response.json({ error: "Today's market data didn't give enough clear questions. Check back later." }, { status: 503 });
    }
    return Response.json({ source: "CoinGecko", ...rival });
  } catch (err) {
    const status = err instanceof CoinGeckoError ? err.status : 500;
    return Response.json({ error: err instanceof CoinGeckoError ? err.message : "Live market data is unavailable right now." }, { status: status === 429 ? 429 : 502 });
  }
}
