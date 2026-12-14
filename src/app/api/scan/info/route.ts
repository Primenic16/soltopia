import { CoinGeckoError } from "@/lib/coingecko/client";
import { cachedCoinCard, cachedTokenCard } from "@/lib/scanner/fetch";
import { isCoinId, isRange, TOKEN_RANGES } from "@/lib/scanner/info";
import { makeLimiter } from "@/lib/scanner/rateLimit";
import { checkAddress, isNetwork } from "@/lib/scanner/scan";

// GET /api/scan/info?type=coin&id=bitcoin&range=7d
// GET /api/scan/info?type=token&network=solana&address=<mint>&range=1d
// The FREE info card on Arnold's Big Screen: price, chart, market cap/FDV, volume, 24h change.
// The paid Full check lives at /api/scan (tokens) and /api/scan/coin (coins).
const allow = makeLimiter(40, 60_000);

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const who = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!allow(who).ok) return Response.json({ error: "Slow down a little, then try again." }, { status: 429 });
  const range = q.get("range") ?? "7d";
  if (!isRange(range)) return Response.json({ error: "Unknown chart range." }, { status: 400 });
  try {
    if (q.get("type") === "coin") {
      const id = q.get("id") ?? "";
      if (!isCoinId(id)) return Response.json({ error: "That isn't a CoinGecko coin id." }, { status: 400 });
      const card = await cachedCoinCard(id, range);
      return card ? Response.json(card) : Response.json({ error: "CoinGecko has no coin with that id." }, { status: 404 });
    }
    const net = q.get("network") ?? "solana";
    if (!isNetwork(net)) return Response.json({ error: "Pick Solana, Base or Ethereum." }, { status: 400 });
    const check = checkAddress(q.get("address") ?? "", net);
    if (!check.ok) return Response.json({ error: check.error }, { status: 400 });
    const r = TOKEN_RANGES.includes(range) ? (range as "1d" | "7d" | "30d") : "7d";
    const card = await cachedTokenCard(check.network, check.address, r);
    const where = net === "solana" ? "Solana" : net === "base" ? "Base" : "Ethereum";
    return card ? Response.json(card) : Response.json({ error: `CoinGecko has no token at that address on ${where}. Check the address, or try another network.` }, { status: 404 });
  } catch (err) {
    const rate = err instanceof CoinGeckoError && err.status === 429;
    return Response.json({ error: rate ? "The market feed is busy right now. Try again in a minute." : "Arnold's screen lost the signal to CoinGecko." }, { status: rate ? 429 : 502 });
  }
}
