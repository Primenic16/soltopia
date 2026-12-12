// The owner's featured coins (2026-12-12: "emphasis is on bitcoin and solana, emphasize on eth, bnb,
// hype too"), in display order. Ids checked against CoinGecko's API ("hyperliquid" is HYPE).
// Where the game picks a coin, it prefers these unless a lesson needs others (stablecoins, smaller caps).
export const FEATURED_COINS = ["bitcoin", "solana", "ethereum", "binancecoin", "hyperliquid"] as const;
const SET = new Set<string>(FEATURED_COINS);

export const isFeatured = (id: string) => SET.has(id);

/** The featured coins among `xs` (in their original order), or all of `xs` when none are there. */
export function preferFeatured<T extends { id: string }>(xs: T[]): T[] {
  const f = xs.filter((x) => SET.has(x.id));
  return f.length ? f : xs;
}
