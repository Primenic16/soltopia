// Character powers inside Arena fights (owner 2026-12-13). A power is a live CoinGecko card (content/powers.ts,
// served by /api/power). In a fight it is a hint at most: it must never contain or point to the answer.
// hintCard() is the gate both for your own power and for the card an islander bot shows when it fires theirs.
import type { ChoiceStep } from "./lesson/types.ts";
import type { PowerCard } from "../content/powers.ts";
import { FEATURED_COINS } from "./market/featured.ts";
import { api } from "./api.ts";

const ALIASES: Record<string, string[]> = {
  bitcoin: ["bitcoin", "btc"],
  solana: ["solana", "sol"],
  ethereum: ["ethereum", "eth", "ether"],
  binancecoin: ["bnb", "binance"],
  hyperliquid: ["hyperliquid", "hype"],
};
/** Answer words too common to check for inside a card (they'd block every card). */
const GENERIC = new Set(["up", "down", "fear", "greed", "yes", "no", "true", "false", "both", "neither"]);

const words = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
const mentions = (text: string, coin: string) => (ALIASES[coin] ?? [coin]).some((a) => text.includes(` ${a} `));

/**
 * The coin a per-coin power reads on this question. Lesson questions: the featured coin the question talks
 * about (themed), else Bitcoin. Live questions: a featured coin the question does NOT mention, so the card
 * can't carry the answer.
 */
export function powerCoinFor(q: ChoiceStep): string {
  const text = words([q.prompt, ...q.choices.map((c) => c.label)].join(" "));
  const named = FEATURED_COINS.filter((c) => mentions(text, c));
  if (!q.data) return named[0] ?? "bitcoin";
  return FEATURED_COINS.find((c) => !named.includes(c) && c !== q.data!.coin) ?? "bitcoin";
}

/**
 * The card as a safe hint for question `q`, or null when it can't be shown:
 * - on a live question, any card read from the same CoinGecko endpoint (it would hold the answer);
 * - any card whose text names one of the answer options.
 */
export function hintCard(card: PowerCard, q: ChoiceStep): PowerCard | null {
  if (q.data) {
    const ep = q.data.endpoint.split("?")[0];
    if (card.endpoint.includes(ep)) return null;
  }
  // Any option named on the card is out: the right one would give it away, a wrong one helps by elimination
  // (a trending list with market-cap ranks next to "which has the biggest market cap?").
  const text = words(JSON.stringify(card));
  for (const c of q.choices) {
    const core = c.label.replace(/\s*\([^)]*\)\s*$/, "").trim().toLowerCase();
    if (core.length >= 3 && !GENERIC.has(core) && text.includes(words(core))) return null;
  }
  return card;
}

/** One power card from /api/power, or null when CoinGecko (or the network) fails: the caller skips it quietly
 *  and nothing is charged. */
export async function fetchPower(kind: string, coin: string, get: typeof fetch = fetch): Promise<PowerCard | null> {
  try {
    const res = await get(api(`/api/power?kind=${encodeURIComponent(kind)}&coin=${encodeURIComponent(coin)}`));
    if (!res.ok) return null;
    const card = (await res.json()) as PowerCard;
    return card && typeof card.fetchedAt === "string" ? card : null;
  } catch {
    return null;
  }
}
