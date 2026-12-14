import { cachedCoinWeek } from "@/lib/market/data";

// GET /api/coins → every character's coin with its 24-hour % change and logo (content/charCoins.ts), from one shared
// CoinGecko /coins/markets call cached about 5 minutes. Never called from the client to CoinGecko directly.
// On failure: 503, and the game uses 100% strength with "market data unavailable".
export async function GET() {
  try {
    return Response.json(await cachedCoinWeek());
  } catch {
    return Response.json({ error: "Market data unavailable right now." }, { status: 503 });
  }
}
