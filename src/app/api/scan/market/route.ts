import { connection } from "next/server";
import { cachedTab } from "@/lib/scanner/fetch";
import { isKind, isTab } from "@/lib/scanner/market";

// GET /api/scan/market?tab=top|trending|gainers|volume|new&kind=coins|tokens
// The free market tabs under Arnold's Big Screen, like CoinGecko's app. Real CoinGecko data only,
// cached 90 s per tab (lib/scanner/fetch.ts); floors and de-duplication in lib/scanner/market.ts.
export async function GET(request: Request) {
  await connection();
  const q = new URL(request.url).searchParams;
  const tab = q.get("tab") ?? "top";
  const kind = q.get("kind") ?? "coins";
  if (!isTab(tab) || !isKind(kind)) return Response.json({ error: "Unknown tab." }, { status: 400 });
  try {
    return Response.json(await cachedTab(tab, kind));
  } catch {
    return Response.json({ error: "This list can't reach CoinGecko right now." }, { status: 502 });
  }
}
