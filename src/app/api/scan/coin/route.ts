import { CoinGeckoError } from "@/lib/coingecko/client";
import { cachedCoinCheck } from "@/lib/scanner/fetch";
import { isCoinId, type CoinCheckResponse } from "@/lib/scanner/info";
import { makeLimiter } from "@/lib/scanner/rateLimit";

// GET /api/scan/coin?id=bitcoin → the paid coin Full check (20 $TOPIA, charged by the game only after
// ok: true): supply, all-time high, rank, trading vs size, exchanges, categories. Real data only.
const allow = makeLimiter(8, 60_000);
const reply = (body: CoinCheckResponse, status: number) => Response.json(body, { status });

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!isCoinId(id)) return reply({ ok: false, reason: "invalid", error: "That isn't a CoinGecko coin id." }, 400);
  const who = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const gate = allow(who);
  if (!gate.ok) return reply({ ok: false, reason: "rate-limit", error: `Arnold's screen needs a breather. Try again in ${gate.retryAfterS} seconds.` }, 429);
  try {
    const result = await cachedCoinCheck(id);
    return result ? reply({ ok: true, result }, 200) : reply({ ok: false, reason: "not-found", error: "CoinGecko has no coin with that id." }, 404);
  } catch (err) {
    const rate = err instanceof CoinGeckoError && err.status === 429;
    return reply({ ok: false, reason: rate ? "rate-limit" : "upstream", error: rate ? "The market feed is busy right now. Try again in a minute." : "Arnold's screen lost the signal to CoinGecko." }, rate ? 429 : 502);
  }
}
