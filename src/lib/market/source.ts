// "Live from CoinGecko · <dataset> · updated N min ago": the label behind every live number
// (owner 2026-12-12, tap-to-source). Dataset names follow CoinGecko's API docs sections.

/** CoinGecko endpoint → the dataset name players see. Unknown endpoints show as they are. */
export function sourceLabel(endpoint: string): string {
  const e = endpoint.split("?")[0];
  if (e === "/coins/markets") return "Coins markets";
  if (e === "/global") return "Global market data";
  if (/^\/coins\/[^/]+\/ohlc$/.test(e)) return "Coin OHLC candles";
  if (/^\/coins\/[^/]+\/market_chart/.test(e)) return "Coin market chart";
  if (e === "/search/trending") return "Trending search";
  if (e === "/coins/top_gainers_losers") return "Top gainers";
  if (e === "/coins/list/new") return "Newly listed coins";
  if (/^\/coins\/[^/]+\/tickers$/.test(e)) return "Coin tickers (exchanges)";
  if (e === "/coins/categories") return "Coin categories";
  if (e.startsWith("/exchanges")) return "Exchanges";
  if (/^\/onchain\/networks\/[^/]+\/tokens\/[^/]+\/info$/.test(e)) return "Onchain token info (GeckoTerminal)";
  if (/^\/onchain\/networks\/[^/]+\/tokens\/[^/]+$/.test(e)) return "Onchain token data (GeckoTerminal)";
  if (/\/ohlcv\//.test(e)) return "Onchain pool chart (GeckoTerminal)";
  if (e === "/onchain/pools/megafilter") return "Onchain pool filter (GeckoTerminal)";
  if (e.startsWith("/onchain")) return "GeckoTerminal onchain pools";
  if (/^\/coins\/[^/]+$/.test(e)) return "Coin data";
  return e;
}

/** "just now", "4 min ago", "2 h ago" from the real fetch time. */
export function ago(iso: string, now: number): string {
  const min = Math.floor((now - Date.parse(iso)) / 60_000);
  if (!Number.isFinite(min)) return "";
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  return `${Math.floor(min / 60)} h ago`;
}

/** The full line, e.g. "Live from CoinGecko · Coins markets · updated 3 min ago". */
export function sourceText(endpoint: string, fetchedAt: string, now: number): string {
  const when = ago(fetchedAt, now);
  return `Live from CoinGecko · ${sourceLabel(endpoint)}${when ? ` · updated ${when}` : ""}`;
}
