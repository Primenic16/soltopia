import { CoinGeckoError } from "@/lib/coingecko/client";
import { shiftOf } from "@/lib/market/coinDesk";
import { cachedCoinDesk } from "@/lib/market/data";

// GET /api/desk/coin → Arnold's coin of the shift: one coin per 8-hour UTC shift
// (00:00 high cap, 08:00 mid cap, 16:00 low cap) with its real CoinGecko data,
// a story from CoinGecko's own description and data, and one question.
// ?shift=0|1|2 previews one of today's three shifts (for building the screen).
// Real data only: if it can't be fetched we say "No signal", never stand-in numbers.
export async function GET(request: Request) {
  const now = new Date();
  const pick = new URL(request.url).searchParams.get("shift");
  const shift = pick && /^[012]$/.test(pick) ? shiftOf(new Date(`${now.toISOString().slice(0, 10)}T${String(Number(pick) * 8).padStart(2, "0")}:30:00Z`)) : shiftOf(now);
  try {
    const desk = await cachedCoinDesk(shift.key);
    if (!desk) return Response.json({ error: "No signal: no coin fit this shift's band right now.", shift }, { status: 503 });
    return Response.json({ source: "CoinGecko", ...desk });
  } catch (err) {
    const status = err instanceof CoinGeckoError ? err.status : 500;
    return Response.json({ error: `No signal: ${err instanceof CoinGeckoError ? err.message : "live market data is unavailable right now."}`, shift }, { status: status === 429 ? 429 : 502 });
  }
}
