"use client";
// Sharing Soltopia on X (owner 2026-12-13: "you can also earn $topia by sharing the game on x").
// The button opens X's web intent with a prefilled post and the game link with the player's referral code.
// The daily reward is honour-based (X doesn't let us confirm a post cheaply) and capped at once a day.
// The referral code is kept so a server can later pay "a friend joined through your link" (needs Supabase).

const REF_KEY = "soltopia.ref";
const REFERRED_KEY = "soltopia.referredBy";

/** This player's referral code: random, made once, stored on this device. */
export function refCode(): string {
  try {
    let c = localStorage.getItem(REF_KEY);
    if (!c) {
      c = Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");
      localStorage.setItem(REF_KEY, c);
    }
    return c;
  } catch {
    return "";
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

export const SHARE_TEXT = "I'm learning crypto on Soltopia with Sollie the dodo, using real market data from CoinGecko. Game money only. Play free:";

/** X web intent with the post text and this player's game link. */
export function shareUrl(origin: string): string {
  const link = `${origin}/play?ref=${refCode()}`;
  return `https://twitter.com/intent/tweet?${new URLSearchParams({ text: SHARE_TEXT, url: link })}`;
}
