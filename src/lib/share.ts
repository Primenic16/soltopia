"use client";
import { api } from "@/lib/api";
// Sharing Soltopia on X (owner 2026-12-13: "you can also earn $topia by sharing the game on x").
// The button opens X's web intent with a prefilled post and the game link with the player's referral code.
// The daily reward is honour-based (X doesn't let us confirm a post cheaply) and capped at once a day.
// Referrals (Supabase, /api/referral): sharing registers your code with a secret token kept on this device;
// a friend who arrived through your link reports their first cleared mission; your game then collects
// EARN.referral per friend (the server caps it at 5 a day). Without Supabase the calls just fail quietly.

const REF_KEY = "soltopia.ref";
const REFERRED_KEY = "soltopia.referredBy";
const TOKEN_KEY = "soltopia.refToken";
const DEVICE_KEY = "soltopia.device";
const JOINED_KEY = "soltopia.refJoined";
const CLAIM_AT_KEY = "soltopia.refClaimAt";

const ALPHA = "abcdefghjkmnpqrstuvwxyz23456789";
const randomId = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => ALPHA[b % ALPHA.length]).join("");
function stored(key: string, make: () => string): string {
  try {
    let v = localStorage.getItem(key);
    if (!v) {
      v = make();
      localStorage.setItem(key, v);
    }
    return v;
  } catch {
    return "";
  }
}
const post = (body: object) =>
  fetch(api("/api/referral"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);

/** This player's referral code: random, made once, stored on this device. */
export const refCode = () => stored(REF_KEY, () => randomId(6));

/** Registers this player's code with the server (on share). Safe to repeat. */
export function registerRef() {
  const code = refCode(), token = stored(TOKEN_KEY, () => randomId(24));
  if (code && token) void post({ action: "register", code, token });
}

/**
 * Runs on play screens. A referred player reports once, after their first cleared mission; a player who
 * has shared collects confirmed friends at most every 30 minutes. Returns how many friends to pay for.
 */
export async function syncReferrals(clearedMissions: number): Promise<number> {
  try {
    const by = localStorage.getItem(REFERRED_KEY);
    if (by && clearedMissions > 0 && !localStorage.getItem(JOINED_KEY)) {
      const r = await post({ action: "join", device: stored(DEVICE_KEY, () => randomId(16)), code: by });
      if (r) localStorage.setItem(JOINED_KEY, "1");
    }
    const code = localStorage.getItem(REF_KEY), token = localStorage.getItem(TOKEN_KEY);
    const last = Number(localStorage.getItem(CLAIM_AT_KEY) ?? 0);
    if (!code || !token || Date.now() - last < 30 * 60_000) return 0;
    localStorage.setItem(CLAIM_AT_KEY, String(Date.now()));
    const r = (await post({ action: "claim", code, token })) as { friends?: number } | null;
    return typeof r?.friends === "number" && r.friends > 0 ? r.friends : 0;
  } catch {
    return 0;
  }
}

/** Remembers who sent this player (?ref=code on arrival), first one wins. */
export function rememberReferrer(search: string) {
  try {
    const r = new URLSearchParams(search).get("ref");
    if (r && /^[a-z0-9]{4,12}$/.test(r) && !localStorage.getItem(REFERRED_KEY) && r !== localStorage.getItem(REF_KEY)) localStorage.setItem(REFERRED_KEY, r);
  } catch {
    /* storage off: nothing to remember */
  }
}

export const SHARE_TEXT = [
  "I'm learning crypto on Soltopia with Sollie the dodo, using real market data from CoinGecko.",
  "A free game made by @primenic_eth.",
  "Game money only. Play:",
].join("\n\n");

/**
 * The game's public address, from ONE place: NEXT_PUBLIC_SITE_URL (set it once the domain exists),
 * else the address this page is served from. The mobile app needs the env value (its own origin is local).
 */
export function siteUrl(): string {
  const env = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  if (env) return env;
  // Store app: the WebView origin is localhost, so share the hosted site instead.
  return api("") || (typeof window === "undefined" ? "" : window.location.origin);
}

/**
 * This player's game link with their ?ref= code. `path` is /play by default; a moment share uses
 * /s?m=<moment>&n=<name> (app/s/route.ts), whose page gives X a preview card and then opens /play.
 */
export function shareLink(path = "/play"): string {
  return `${siteUrl()}${path}${path.includes("?") ? "&" : "?"}ref=${refCode()}`;
}

/** The link a moment share points at: its preview page, with the moment and the player's name. */
export const momentPath = (key: string, name: string | null) => `/s?${new URLSearchParams({ m: key, ...(name ? { n: name.slice(0, 24) } : {}) })}`;

/** X web intent with the post text and this player's game link (?ref= referral code). */
export function shareUrl(text: string = SHARE_TEXT, path?: string): string {
  return `https://twitter.com/intent/tweet?${new URLSearchParams({ text, url: shareLink(path) })}`;
}
