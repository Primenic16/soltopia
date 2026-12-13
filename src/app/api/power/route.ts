import { CoinGeckoError } from "@/lib/coingecko/client";
import { buildPower, PowerInputError } from "@/lib/market/powers";
import { FEATURED_COINS } from "@/lib/market/featured";
import { POWER_KINDS, type PowerKind } from "@/content/powers";

// GET /api/power?kind=<power>&coin=<featured coin id> → one character power card (content/powers.ts).
// Coins are limited to the featured list and every read is a shared server cache, so player taps
// never turn into per-player CoinGecko calls. On failure: an error, and the client doesn't charge.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const kind = q.get("kind") as PowerKind | null;
  const coin = q.get("coin") ?? "solana";
  if (!kind || !POWER_KINDS.has(kind)) return Response.json({ error: "Unknown power." }, { status: 400 });
  if (!(FEATURED_COINS as readonly string[]).includes(coin)) return Response.json({ error: "Unknown coin." }, { status: 400 });
  try {
    return Response.json(await buildPower(kind, coin));
  } catch (err) {
    if (err instanceof PowerInputError) return Response.json({ error: err.message }, { status: 422 });
    const status = err instanceof CoinGeckoError ? err.status : 500;
    return Response.json({ error: "No signal from CoinGecko right now. We never make numbers up." }, { status: status === 429 ? 429 : 502 });
  }
}
