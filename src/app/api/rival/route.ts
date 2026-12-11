import { CoinGeckoError } from "@/lib/coingecko/client";
import { cachedRival } from "@/lib/market/data";

// GET /api/rival → today's Daily Rival (UTC day), the same for every player.
// Real CoinGecko data only; if it can't be fetched we say so (no stand-in data).
export async function GET(request: Request) {
  const day = new Date().toISOString().slice(0, 10);
  // Level = worlds the player has reached (1 to 6); questions only come from those worlds.
  const level = Math.max(1, Math.min(6, Number(new URL(request.url).searchParams.get("level")) || 1));
  try {
    const rival = await cachedRival(day, level);
    if (rival.steps.length < 3) {
      return Response.json({ error: "Today's market data didn't give enough clear questions. Check back later." }, { status: 503 });
    }
    return Response.json({ source: "CoinGecko", level, ...rival });
  } catch (err) {
    const status = err instanceof CoinGeckoError ? err.status : 500;
    return Response.json({ error: err instanceof CoinGeckoError ? err.message : "Live market data is unavailable right now." }, { status: status === 429 ? 429 : 502 });
  }
}
