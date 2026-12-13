import "server-only";
// Character power cards (content/powers.ts). Every read is a shared server cache (at least 60 s, most
// longer), so players never cause per-player CoinGecko calls: one top-100 /coins/markets read serves nine
// powers. Numbers are CoinGecko's; when a read fails the route returns an error and the client doesn't
// charge the use. Wording: facts about the past only, no advice, no predictions.
import { cacheLife } from "next/cache";
import { getTopMarkets, getTrendingCoins, getYearChart, type TopRow } from "@/lib/coingecko/client";
import { cachedCategories, cachedExchanges, cachedGlobal, cachedOhlc, cachedSearch, cachedTrendingPools } from "./data";
import { getCoinProfile } from "@/lib/coingecko/client";
import { kindOf, type Candle } from "./candles";
import type { PowerCard, PowerKind } from "@/content/powers";

async function cachedTop100() {
  "use cache";
  cacheLife({ stale: 60, revalidate: 120, expire: 600 });
  return { rows: await getTopMarkets(100), fetchedAt: new Date().toISOString() };
}
async function cachedTrending() {
  "use cache";
  cacheLife({ stale: 120, revalidate: 300, expire: 900 });
  return { coins: await getTrendingCoins(), fetchedAt: new Date().toISOString() };
}
async function cachedYear(id: string) {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 6 * 3600, expire: 86400 });
  return { prices: (await getYearChart(id)).prices, fetchedAt: new Date().toISOString() };
}
async function cachedProfile(id: string) {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 86400, expire: 7 * 86400 });
  return { profile: await getCoinProfile(id), fetchedAt: new Date().toISOString() };
}

// ---- formatting (no rounding tricks: values are shown as CoinGecko gives them, just shortened) ----
export const usd = (n: number) =>
  n >= 1e12 ? `$${(n / 1e12).toFixed(2)}T` : n >= 1e9 ? `$${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1000 ? `$${Math.round(n).toLocaleString("en-US")}` : n >= 1 ? `$${n.toFixed(2)}` : `$${n.toPrecision(3)}`;
export const pct = (n: number | null | undefined) => (n == null ? "n/a" : `${n > 0 ? "+" : ""}${n.toFixed(2)}%`);
const tone = (n: number | null | undefined) => (n == null ? undefined : n > 0 ? ("up" as const) : n < 0 ? ("down" as const) : undefined);
const num = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : Math.round(n).toLocaleString("en-US"));

/** Average absolute day-to-day change over the 7-day hourly sparkline (Amara). */
export function usualDailyMove(spark: number[]): number | null {
  if (spark.length < 48) return null;
  const moves: number[] = [];
  for (let i = 24; i < spark.length; i += 24) moves.push(Math.abs((spark[i] - spark[i - 24]) / spark[i - 24]) * 100);
  return moves.length ? moves.reduce((a, b) => a + b, 0) / moves.length : null;
}

/** Valentina's checklist and the flags it puts on a pool. Thresholds are teaching rules of thumb. */
export const RISK_CHECKLIST = [
  "Is the pool less than a day old?",
  "Is there less than $100k of liquidity (money in the pool)?",
  "Are buys and sells very lopsided?",
  "Does the name copy a famous coin?",
];
export function poolFlags(p: { liquidityUsd: number; buys24h: number; sells24h: number; createdAt: string | null; baseToken: string }, now: number): string[] {
  const f: string[] = [];
  if (p.createdAt && now - Date.parse(p.createdAt) < 86_400_000) f.push("Under a day old");
  if (p.liquidityUsd < 100_000) f.push("Thin liquidity");
  const t = p.buys24h + p.sells24h;
  if (t > 20 && (p.buys24h / t > 0.8 || p.sells24h / t > 0.8)) f.push("Lopsided trading");
  if (/^(w?btc|bitcoin|w?eth|ether|sol|solana|usdc|usdt|bnb)$/i.test(p.baseToken.trim())) f.push("Famous name");
  return f;
}

export function candleWord(c: Candle): string {
  const k = kindOf(c);
  return k === "bullish" ? "Up candle" : k === "bearish" ? "Down candle" : "Undecided (tiny body)";
}

export class PowerInputError extends Error {}

export async function buildPower(kind: PowerKind, coin: string): Promise<PowerCard> {
  const row = async () => {
    const t = await cachedTop100();
    const r = t.rows.find((x) => x.id === coin);
    if (!r) throw new PowerInputError("That coin isn't in the top 100 right now.");
    return { r, at: t.fetchedAt };
  };
  switch (kind) {
    case "range7": {
      const { candles, fetchedAt } = await cachedOhlc(coin, 7);
      if (!candles.length) throw new Error("No candles came back.");
      const hi = Math.max(...candles.map((c) => c.h)), lo = Math.min(...candles.map((c) => c.l)), now = candles[candles.length - 1].c;
      const where = hi > lo ? (now - lo) / (hi - lo) : 0.5;
      return { kind, title: "The 7-day high and low", rows: [{ label: "7-day high", value: usd(hi) }, { label: "7-day low", value: usd(lo) }, { label: "Latest close", value: usd(now) }], gauge: { value: where, low: "At the low", high: "At the high", label: `${Math.round(where * 100)}% of the way from the week's low to its high` }, endpoint: `/coins/${coin}/ohlc`, fetchedAt };
    }
    case "trending": {
      const { coins, fetchedAt } = await cachedTrending();
      return { kind, title: "Most searched right now", list: coins.slice(0, 7).map((c, i) => ({ label: `${i + 1}. ${c.name}`, value: c.symbol.toUpperCase(), sub: c.market_cap_rank ? `Rank #${c.market_cap_rank} by market cap` : "No market-cap rank" })), endpoint: "/search/trending", fetchedAt };
    }
    case "coolhead": {
      const { r, at } = await row();
      const usual = usualDailyMove(r.sparkline7d), today = r.change.h24;
      if (usual == null || today == null) throw new Error("Not enough data for this coin.");
      const ratio = Math.abs(today) / Math.max(usual, 0.01);
      const word = ratio < 1.5 ? "Normal day" : ratio < 3 ? "Bigger than usual" : "Extreme day";
      return { kind, title: word, rows: [{ label: "Last 24h", value: pct(today), tone: tone(today) }, { label: "Usual daily move this week", value: `±${usual.toFixed(2)}%` }], gauge: { value: Math.min(ratio / 4, 1), low: "Normal", high: "Extreme", label: `Today's move is ${ratio.toFixed(1)}× its usual daily move` }, endpoint: "/coins/markets", fetchedAt: at };
    }
    case "profile": {
      const { r, at } = await row();
      return { kind, title: `${r.name} at a glance`, rows: [
        { label: "Rank by market cap", value: r.market_cap_rank ? `#${r.market_cap_rank}` : "n/a" },
        { label: "Price", value: usd(r.current_price) },
        { label: "Coins in circulation", value: r.circulating_supply ? num(r.circulating_supply) : "n/a" },
        { label: "Maximum supply", value: r.max_supply ? num(r.max_supply) : "No fixed maximum" },
        { label: "All-time high", value: r.ath ? `${usd(r.ath)}${r.ath_date ? ` (${r.ath_date.slice(0, 10)})` : ""}` : "n/a" },
        { label: "Below the all-time high", value: pct(r.ath_change_percentage), tone: tone(r.ath_change_percentage) },
      ], endpoint: "/coins/markets", fetchedAt: at };
    }
    case "deepdive": {
      const { profile, fetchedAt } = await cachedProfile(coin);
      const text = profile.description.replace(/<[^>]+>/g, "").split(/(?<=\.)\s+/).slice(0, 3).join(" ");
      return { kind, title: `What ${profile.name} is`, text: text || "CoinGecko has no description for this coin.", rows: [
        { label: "Categories", value: profile.categories.slice(0, 4).join(", ") || "n/a" },
        ...(profile.genesisDate ? [{ label: "Started", value: profile.genesisDate }] : []),
      ], endpoint: `/coins/${coin}`, fetchedAt };
    }
    case "longview": {
      const { prices, fetchedAt } = await cachedYear(coin);
      if (prices.length < 30) throw new Error("Not enough history came back.");
      const ps = prices.map((p) => p[1]);
      const first = ps[0], last = ps[ps.length - 1], hi = Math.max(...ps), lo = Math.min(...ps);
      const ch = ((last - first) / first) * 100;
      return { kind, title: "The last year", rows: [{ label: "Change over the year", value: pct(ch), tone: tone(ch) }, { label: "Year high", value: usd(hi) }, { label: "Year low", value: usd(lo) }, { label: "Now", value: usd(last) }], gauge: { value: hi > lo ? (last - lo) / (hi - lo) : 0.5, low: "Year low", high: "Year high", label: "Where today sits in the year's range" }, endpoint: `/coins/${coin}/market_chart`, fetchedAt };
    }
    case "volatility": {
      const { candles, fetchedAt } = await cachedOhlc(coin, 1);
      if (!candles.length) throw new Error("No candles came back.");
      const hi = Math.max(...candles.map((c) => c.h)), lo = Math.min(...candles.map((c) => c.l));
      const swing = ((hi - lo) / lo) * 100;
      const word = swing < 3 ? "Calm" : swing < 7 ? "Lively" : "Wild";
      return { kind, title: word, rows: [{ label: "24h high", value: usd(hi) }, { label: "24h low", value: usd(lo) }, { label: "Swing, low to high", value: `${swing.toFixed(2)}%` }], gauge: { value: Math.min(swing / 12, 1), low: "Calm", high: "Wild", label: `A ${swing.toFixed(1)}% swing in 24 hours` }, endpoint: `/coins/${coin}/ohlc`, fetchedAt };
    }
    case "candles": {
      const { candles, fetchedAt } = await cachedOhlc(coin, 1);
      const last = candles.slice(-3).reverse();
      if (!last.length) throw new Error("No candles came back.");
      return { kind, title: "The last three candles", list: last.map((c, i) => ({ label: i === 0 ? "Latest" : i === 1 ? "Before that" : "Before that", value: candleWord(c), sub: `Open ${usd(c.o)} · close ${usd(c.c)}`, tone: c.c > c.o ? "up" : c.c < c.o ? "down" : undefined })), endpoint: `/coins/${coin}/ohlc`, fetchedAt };
    }
    case "dips": {
      const t = await cachedTop100();
      const down = t.rows.filter((r) => r.change.h24 != null).sort((a, b) => a.change.h24! - b.change.h24!).slice(0, 5);
      return { kind, title: "Fell the most in 24h (top 100)", list: down.map((r) => ({ label: r.name, value: pct(r.change.h24), tone: tone(r.change.h24), sub: usd(r.current_price) })), endpoint: "/coins/markets", fetchedAt: t.fetchedAt };
    }
    case "wave": {
      const { global, fetchedAt } = await cachedGlobal();
      return { kind, title: global.change24h == null ? "The whole market" : global.change24h > 0 ? "The market is up" : global.change24h < 0 ? "The market is down" : "The market is flat", rows: [
        { label: "Whole market value", value: usd(global.totalMarketCapUsd) },
        { label: "24h change", value: pct(global.change24h), tone: tone(global.change24h) },
        { label: "Bitcoin's share", value: `${global.btcDominance.toFixed(1)}%` },
        ...(global.ethDominance != null ? [{ label: "Ether's share", value: `${global.ethDominance.toFixed(1)}%` }] : []),
      ], endpoint: "/global", fetchedAt };
    }
    case "speed": {
      const t = await cachedTop100();
      const s = t.rows.filter((r) => r.change.h24 != null).sort((a, b) => b.change.h24! - a.change.h24!);
      const pick = (r: TopRow) => ({ label: r.name, value: pct(r.change.h24), tone: tone(r.change.h24) });
      return { kind, title: "Top movers, top 100", list: [...s.slice(0, 5).map(pick), ...s.slice(-5).reverse().map(pick)], endpoint: "/coins/markets", fetchedAt: t.fetchedAt };
    }
    case "meme": {
      const [{ rows, fetchedAt }, { global }] = await Promise.all([cachedCategories(), cachedGlobal()]);
      const m = rows.find((c) => c.id === "meme-token");
      if (!m || m.market_cap_change_24h == null) throw new Error("No meme-coin numbers came back.");
      return { kind, title: m.market_cap_change_24h > (global.change24h ?? 0) ? "Memes beat the market today" : "Memes lagged the market today", rows: [
        { label: "Meme coins, 24h", value: pct(m.market_cap_change_24h), tone: tone(m.market_cap_change_24h) },
        { label: "Whole market, 24h", value: pct(global.change24h), tone: tone(global.change24h) },
        ...(m.market_cap ? [{ label: "All meme coins together", value: usd(m.market_cap) }] : []),
      ], endpoint: "/coins/categories + /global", fetchedAt };
    }
    case "onecoin": {
      const { r, at } = await row();
      return { kind, title: r.name, rows: [{ label: "Price", value: usd(r.current_price) }, { label: "24h", value: pct(r.change.h24), tone: tone(r.change.h24) }, { label: "7 days", value: pct(r.change.d7), tone: tone(r.change.d7) }], endpoint: "/coins/markets", fetchedAt: at };
    }
    case "strength": {
      const { r, at } = await row();
      const ratio = (r.total_volume / r.market_cap) * 100;
      const word = ratio < 3 ? "A light day" : ratio < 10 ? "Normal muscle" : "Heavy trading";
      return { kind, title: word, rows: [{ label: "Traded in 24h", value: usd(r.total_volume) }, { label: "Market cap", value: usd(r.market_cap) }, { label: "Traded vs size", value: `${ratio.toFixed(1)}%` }, { label: "24h change", value: pct(r.change.h24), tone: tone(r.change.h24) }], gauge: { value: Math.min(ratio / 20, 1), low: "Light", high: "Heavy", label: "A move on heavy trading has more behind it than one on a light day" }, endpoint: "/coins/markets", fetchedAt: at };
    }
    case "earlybird": {
      const { pools, fetchedAt } = await cachedTrendingPools();
      const now = Date.now();
      return { kind, title: "Spot the risk", checklist: RISK_CHECKLIST, list: pools.slice(0, 6).map((p) => ({ label: p.name, value: usd(p.liquidityUsd), sub: `Liquidity · ${p.buys24h} buys, ${p.sells24h} sells in 24h`, flags: poolFlags(p, now) })), endpoint: "/onchain/networks/solana/trending_pools", fetchedAt };
    }
    case "scamshield": {
      const { r } = await row();
      const { results, fetchedAt } = await cachedSearch(r.symbol);
      const same = results.filter((c) => c.symbol.toLowerCase() === r.symbol.toLowerCase() || c.name.toLowerCase() === r.name.toLowerCase()).slice(0, 6);
      return { kind, title: same.length > 1 ? `${same.length} coins answer to "${r.symbol.toUpperCase()}"` : "No look-alikes found", list: same.map((c) => ({ label: c.name, value: c.id === r.id ? "The real one" : "Not the same coin", sub: c.market_cap_rank ? `Rank #${c.market_cap_rank}` : "Unranked", tone: c.id === r.id ? "up" : "down" })), endpoint: "/search", fetchedAt };
    }
    case "clutch": {
      const { rows, fetchedAt } = await cachedExchanges();
      return { kind, title: "Biggest exchanges by 24h volume", list: rows.slice(0, 6).map((e, i) => ({ label: `${i + 1}. ${e.name}`, value: e.trade_volume_24h_btc != null ? `${num(e.trade_volume_24h_btc)} BTC` : "n/a", sub: e.year_established ? `Since ${e.year_established}` : undefined })), endpoint: "/exchanges", fetchedAt };
    }
  }
}
