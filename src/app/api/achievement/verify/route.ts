import { ACHIEVEMENTS } from "@/content/achievements";
import { achievementMemo } from "@/lib/achievements";
import { isAddress, isSignature, verifyAchievementTx, type ParsedTx } from "@/lib/solana/verify";

// POST /api/achievement/verify { achievement, wallet, signature }
// Reads the transaction from Solana devnet and checks it is a valid Soltopia
// achievement record. No keys involved: the player's wallet signed it.
// Note: this proves the wallet recorded the claim on-chain; progress itself
// lives in the player's browser for this hackathon build.

const RPC = process.env.SOLANA_DEVNET_RPC_URL || "https://api.devnet.solana.com";

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, reason: "Body must be JSON." }, { status: 400 });
  }
  const { achievement, wallet, signature } = body;
  const def = ACHIEVEMENTS.find((a) => a.id === achievement && a.onchain);
  if (!def) return Response.json({ ok: false, reason: "Unknown on-chain achievement." }, { status: 400 });
  if (!isAddress(wallet) || !isSignature(signature)) return Response.json({ ok: false, reason: "Bad wallet address or signature." }, { status: 400 });

  try {
    const res = await fetch(RPC, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getTransaction",
        params: [signature, { encoding: "jsonParsed", commitment: "confirmed", maxSupportedTransactionVersion: 0 }],
      }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    const json = (await res.json()) as { result?: ParsedTx; error?: { message: string } };
    if (!res.ok || json.error) return Response.json({ ok: false, reason: "Solana devnet RPC error. Try again shortly." }, { status: 502 });
    const result = verifyAchievementTx(json.result ?? null, { signature, wallet, memo: achievementMemo(def.id) });
    return Response.json({ ...result, cluster: "devnet", memo: achievementMemo(def.id) }, { status: result.ok ? 200 : 404 });
  } catch {
    return Response.json({ ok: false, reason: "Couldn't reach Solana devnet." }, { status: 502 });
  }
}
