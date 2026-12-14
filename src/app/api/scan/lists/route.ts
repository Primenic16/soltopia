import { connection } from "next/server";
import { cachedMarketLists } from "@/lib/scanner/fetch";

// GET /api/scan/lists → the two free lists under Arnold's Big Screen: Solana tokens by 24h volume
// and by 24h price rise, from CoinGecko onchain pool data (cached 90 s, floors in lib/scanner/lists.ts).
// Free to look at; scanning a token from a list costs the normal 20 $TOPIA. Real data only.
export async function GET() {
  // Per request (the data itself is cached 90 s), so a build without the key never bakes in an error.
  await connection();
  try {
    return Response.json(await cachedMarketLists());
  } catch {
    return Response.json({ error: "The market lists can't reach CoinGecko right now." }, { status: 502 });
  }
}
