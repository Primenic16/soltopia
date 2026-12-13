import { createHash } from "node:crypto";
import { rpc, supabaseReady, SupabaseError } from "@/lib/supabase/rpc";

// POST /api/referral  { action: "register" | "join" | "claim", ... }
// register { code, token }  → saves the share code with the hash of its secret token
// join     { device, code } → a friend who arrived via ?ref=code reports their first cleared mission
// claim    { code, token }  → how many friends to pay the referrer for now (the game pays REFERRAL_REWARD each)
// Without Supabase configured it answers 503 and the game simply doesn't show referral rewards.
const CODE = /^[a-z0-9]{4,12}$/;
const DEVICE = /^[a-z0-9]{8,32}$/;
const TOKEN = /^[a-z0-9]{16,64}$/;
const hash = (t: string) => createHash("sha256").update(t).digest("hex");

export async function POST(req: Request) {
  if (!supabaseReady()) return Response.json({ error: "Referrals aren't set up yet." }, { status: 503 });
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  const s = (k: string) => (typeof b[k] === "string" ? (b[k] as string) : "");
  try {
    switch (b.action) {
      case "register":
        if (!CODE.test(s("code")) || !TOKEN.test(s("token"))) break;
        return Response.json({ ok: await rpc<boolean>("referral_register", { p_code: s("code"), p_token_hash: hash(s("token")) }) });
      case "join":
        if (!DEVICE.test(s("device")) || !CODE.test(s("code"))) break;
        return Response.json({ ok: await rpc<boolean>("referral_join", { p_device: s("device"), p_code: s("code") }) });
      case "claim":
        if (!CODE.test(s("code")) || !TOKEN.test(s("token"))) break;
        return Response.json({ friends: await rpc<number>("referral_claim", { p_code: s("code"), p_token_hash: hash(s("token")) }) });
    }
    return Response.json({ error: "Bad request." }, { status: 400 });
  } catch (err) {
    return Response.json({ error: err instanceof SupabaseError ? err.message : "Referrals are unavailable right now." }, { status: 502 });
  }
}
