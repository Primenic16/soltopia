import { CoinGeckoError } from "@/lib/coingecko/client";
import { cachedScan } from "@/lib/scanner/fetch";
import { makeLimiter } from "@/lib/scanner/rateLimit";
import { checkAddress, isNetwork, type ScanResponse } from "@/lib/scanner/scan";

// GET /api/scan?network=solana|base|eth&address=<contract address>
// Arnold's market screen: live CoinGecko onchain facts and risk flags for one token.
// The address is checked before anything is sent to CoinGecko. Real data only: a missing field
// comes back as null ("not available"), never a stand-in number. $TOPIA is charged by the game
// only after an ok: true answer, so errors and "not found" cost the player nothing.
const allow = makeLimiter(8, 60_000);

const reply = (body: ScanResponse, status: number, headers?: Record<string, string>) => Response.json(body, { status, headers });

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const net = q.get("network") ?? "solana";
  if (!isNetwork(net)) return reply({ ok: false, reason: "invalid", error: "Pick Solana, Base or Ethereum." }, 400);
  const check = checkAddress(q.get("address") ?? "", net);
  if (!check.ok) return reply({ ok: false, reason: "invalid", error: check.error }, 400);

  const who = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const gate = allow(who);
  if (!gate.ok) return reply({ ok: false, reason: "rate-limit", error: `Arnold's screen needs a breather. Try again in ${gate.retryAfterS} seconds.` }, 429, { "retry-after": String(gate.retryAfterS) });

  try {
    const result = await cachedScan(check.network, check.address);
    if (!result) {
      const where = check.network === "solana" ? "Solana" : check.network === "base" ? "Base" : "Ethereum";
      return reply({ ok: false, reason: "not-found", error: `CoinGecko has no token at that address on ${where}. Check the address, or try another network.` }, 404);
    }
    return reply({ ok: true, result }, 200);
  } catch (err) {
    const rate = err instanceof CoinGeckoError && err.status === 429;
    return reply(
      { ok: false, reason: rate ? "rate-limit" : "upstream", error: rate ? "The market feed is busy right now. Try again in a minute." : "Arnold's screen lost the signal to CoinGecko." },
      rate ? 429 : 502,
    );
  }
}
