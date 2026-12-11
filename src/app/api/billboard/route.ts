import { CoinGeckoError } from "@/lib/coingecko/client";
import { cachedBillboard } from "@/lib/market/data";

// GET /api/billboard → Arnold's live price board (BTC, ETH, SOL, USDC) with his
// one-line reading of each. Real CoinGecko data only; no stand-in numbers.
export async function GET() {
  try {
    const board = await cachedBillboard();
    if (!board.items.length) return Response.json({ error: "No prices came back right now." }, { status: 503 });
    return Response.json(board);
  } catch (err) {
    const status = err instanceof CoinGeckoError ? err.status : 500;
    return Response.json({ error: err instanceof CoinGeckoError ? err.message : "Live prices are unavailable right now." }, { status: status === 429 ? 429 : 502 });
  }
}
