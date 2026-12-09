import { cacheLife } from "next/cache";
import { CoinGeckoError, getMarkets } from "@/lib/coingecko/client";
import { coinGeckoPlan } from "@/lib/coingecko/config";

// GET /api/market?ids=solana,bitcoin
// The browser calls this route; only the server talks to CoinGecko.
// Results are cached for 60 s so many players share one upstream call.

const DEFAULT_IDS = ["solana", "bitcoin", "ethereum", "jupiter-exchange-solana"];
const ID_RE = /^[a-z0-9-]{1,64}$/;

async function cachedMarkets(idsKey: string) {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  return getMarkets(idsKey.split(","));
}

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("ids");
  const ids = raw ? raw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean) : DEFAULT_IDS;
  if (ids.length === 0 || ids.length > 50 || !ids.every((id) => ID_RE.test(id))) {
    return Response.json({ error: "ids must be 1-50 CoinGecko coin ids" }, { status: 400 });
  }

  try {
    const data = await cachedMarkets([...new Set(ids)].sort().join(","));
    return Response.json({ plan: coinGeckoPlan(), source: "CoinGecko", data });
  } catch (err) {
    const status = err instanceof CoinGeckoError ? err.status : 500;
    const message = err instanceof CoinGeckoError ? err.message : "Market data unavailable";
    return Response.json({ error: message }, { status: status >= 500 || status === 429 ? status : 502 });
  }
}
