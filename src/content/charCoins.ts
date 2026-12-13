// Each character is linked to a real coin, and their Arena strength follows that coin's last 7 days
// (owner 2026-12-13: "yes coin list ok, alex and sam usdc"). The table was picked from CoinGecko /coins/markets on
// 2026-12-13 15:15 UTC (notes: COIN_PICKS_2026-12-13.md) and is LOCKED by CoinGecko id: never re-picked by live rank.
// Picking rules: well-known coins only, no stablecoins (except the starters' USDC), wrapped, staked or bridged tokens,
// memecoins, or coins with a scam or exploit history.
//
// The rule: strength = 1 + clamp(7-day % change, -30%, +30%), applied 1:1 to Arena HP and attack. Stats are game
// numbers that follow the market's past week; they say nothing about what comes next. Not financial advice.

export type CharCoin = { id: string; symbol: string; name: string; stable?: true };

export const CHAR_COINS: Record<string, CharCoin> = {
  // Free starters: USDC, a stablecoin, so always 100%. Never fetched for stats.
  alex: { id: "usd-coin", symbol: "USDC", name: "USDC", stable: true },
  sam: { id: "usd-coin", symbol: "USDC", name: "USDC", stable: true },
  // Tier 1 (500 $TOPIA): coins ranked about 50-100.
  finn: { id: "polkadot", symbol: "DOT", name: "Polkadot" },
  mateo: { id: "render-token", symbol: "RENDER", name: "Render" },
  leila: { id: "jupiter-exchange-solana", symbol: "JUP", name: "Jupiter" },
  diego: { id: "pancakeswap-token", symbol: "CAKE", name: "PancakeSwap" },
  hana: { id: "algorand", symbol: "ALGO", name: "Algorand" },
  // Tier 2 (1,000 $TOPIA): coins ranked about 25-50.
  aiko: { id: "uniswap", symbol: "UNI", name: "Uniswap" },
  priya: { id: "bittensor", symbol: "TAO", name: "Bittensor" },
  noah: { id: "sui", symbol: "SUI", name: "Sui" },
  mei: { id: "avalanche-2", symbol: "AVAX", name: "Avalanche" },
  kofi: { id: "litecoin", symbol: "LTC", name: "Litecoin" },
  // Tier 3 (2,500 $TOPIA): the big ones.
  amara: { id: "bitcoin", symbol: "BTC", name: "Bitcoin" },
  jun: { id: "ethereum", symbol: "ETH", name: "Ethereum" },
  valentina: { id: "solana", symbol: "SOL", name: "Solana" },
  sofia: { id: "hyperliquid", symbol: "HYPE", name: "Hyperliquid" },
  rico: { id: "binancecoin", symbol: "BNB", name: "BNB" },
  jaylen: { id: "ripple", symbol: "XRP", name: "XRP" },
  tane: { id: "chainlink", symbol: "LINK", name: "Chainlink" },
};

export const charCoin = (charId: string | undefined | null): CharCoin | undefined => (charId ? CHAR_COINS[charId] : undefined);

/** The coins fetched for stats: every linked coin except the stablecoin. One /coins/markets call. */
export const STAT_COIN_IDS = [...new Set(Object.values(CHAR_COINS).filter((c) => !c.stable).map((c) => c.id))];

/** 7-day moves count up to ±30%. */
export const STRENGTH_CAP = 0.3;
/** Older data than this isn't used: strength falls back to 100% and says "market data unavailable". */
export const STRENGTH_MAX_AGE_MS = 60 * 60 * 1000;

/** What the server sends: each coin's 7-day % change, and when CoinGecko was read. */
export type CoinWeek = { fetchedAt: string; coins: Record<string, { d7: number | null; image: string | null }> };

export type Strength = {
  /** HP and attack multiplier, 0.7 to 1.3. */
  mult: number;
  /** "stable": USDC, fixed at 100%. "live": from fresh data. "unavailable": missing or stale, so 100%. */
  state: "stable" | "live" | "unavailable";
  coin?: CharCoin;
  /** The coin's 7-day change in %, as CoinGecko gave it (uncapped), when live. */
  d7?: number;
  image?: string | null;
  fetchedAt?: string;
};

const NEUTRAL: Strength = { mult: 1, state: "unavailable" };

/** A character's strength today. No coin (mentors, villains, unknown ids): 100%. */
export function strengthOf(charId: string | undefined | null, week: CoinWeek | null | undefined, now: Date): Strength {
  const coin = charCoin(charId);
  if (!coin) return NEUTRAL;
  if (coin.stable) return { mult: 1, state: "stable", coin, image: week?.coins[coin.id]?.image ?? null };
  const row = week?.coins[coin.id];
  const at = week ? Date.parse(week.fetchedAt) : NaN;
  const fresh = Number.isFinite(at) && now.getTime() - at <= STRENGTH_MAX_AGE_MS && at <= now.getTime() + 60_000;
  const d7 = row?.d7;
  if (!fresh || typeof d7 !== "number" || !Number.isFinite(d7)) return { mult: 1, state: "unavailable", coin, image: row?.image ?? null };
  const capped = Math.max(-STRENGTH_CAP, Math.min(STRENGTH_CAP, d7 / 100));
  return { mult: Math.round((1 + capped) * 1000) / 1000, state: "live", coin, d7, image: row?.image ?? null, fetchedAt: week!.fetchedAt };
}

/** "112%". */
export const strengthPct = (s: Strength) => `${Math.round(s.mult * 100)}%`;
/** Applies a strength to an HP or damage number. */
export const boosted = (n: number, s: Strength) => Math.round(n * s.mult);
