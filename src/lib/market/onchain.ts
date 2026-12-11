// Real on-chain questions for World 6 (DEX pools, reading on-chain activity),
// from CoinGecko's on-chain Solana pool data. Pure: answers come from the data.
// Pool names can be faked, so SOL/USDC pools are found by token address, and
// trending pools pass strict filters before they reach a question.
import type { BarPickStep, ChoiceStep, DataSource, FillStep, QuestionStep } from "../lesson/types";

export type Pool = {
  name: string;
  dex: string;
  baseToken: string;
  quoteToken: string;
  liquidityUsd: number;
  volume24hUsd: number;
  buys24h: number;
  sells24h: number;
  createdAt: string | null;
};

export const SOL_MINT = "So11111111111111111111111111111111111111112";
export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

const DEX_NAME: Record<string, string> = {
  orca: "Orca",
  raydium: "Raydium",
  "raydium-clmm": "Raydium CLMM",
  meteora: "Meteora",
  "meteora-damm-v2": "Meteora DAMM v2",
  pumpswap: "PumpSwap",
  phoenix: "Phoenix",
  lifinity: "Lifinity",
};
export const dexName = (id: string) =>
  DEX_NAME[id] ??
  id
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
const usd = (v: number) => (v >= 1e9 ? `$${(v / 1e9).toFixed(2)} billion` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)} million` : `$${Math.round(v / 1e3)}k`);
const src = (endpoint: string, coin: string, coinName: string, fetchedAt: string): DataSource => ({ provider: "CoinGecko", endpoint, coin, coinName, fetchedAt });
const finite = (p: Pool) => Number.isFinite(p.liquidityUsd) && p.liquidityUsd > 0 && Number.isFinite(p.volume24hUsd) && p.volume24hUsd >= 0;
const tx = (p: Pool) => p.buys24h + p.sells24h;

/** The real SOL/USDC pool on each DEX (by token address, biggest per DEX), deepest first. */
export function solUsdcPools(pools: Pool[]): Pool[] {
  const real = pools.filter(
    (p) => finite(p) && ((p.baseToken === SOL_MINT && p.quoteToken === USDC_MINT) || (p.baseToken === USDC_MINT && p.quoteToken === SOL_MINT)),
  );
  const best = new Map<string, Pool>();
  for (const p of real) if (!best.has(p.dex) || best.get(p.dex)!.liquidityUsd < p.liquidityUsd) best.set(p.dex, p);
  return [...best.values()].sort((a, b) => b.liquidityUsd - a.liquidityUsd);
}

/** DEXs and liquidity pools: the same pair on different DEXs. */
export function buildPoolCheck(all: Pool[], fetchedAt: string): QuestionStep[] {
  const pools = solUsdcPools(all).slice(0, 3);
  const out: QuestionStep[] = [];
  if (pools.length < 2) return out;
  const data = src("/onchain/networks/solana/tokens/So111…1112/pools", "SOL/USDC", pools.map((p) => `SOL/USDC on ${dexName(p.dex)}`).join(", "), fetchedAt);
  const byName = [...pools].sort((a, b) => a.dex.localeCompare(b.dex));
  const deep = pools[0];
  const thin = pools[pools.length - 1];
  const liqBars = (xs: Pool[]) => xs.map((p) => ({ label: dexName(p.dex), value: p.liquidityUsd, display: usd(p.liquidityUsd) }));

  if (deep.liquidityUsd >= pools[1].liquidityUsd * 1.2) {
    out.push({
      kind: "bar-pick",
      id: "pool-deepest",
      phase: "conquer",
      prompt: "Tap the deepest SOL/USDC pool.",
      bars: liqBars(byName),
      answer: byName.indexOf(deep),
      explain: `${dexName(deep.dex)} holds the most, with ${usd(deep.liquidityUsd)} in its pool. Each DEX has its own separate pool, so liquidity can differ a lot between them.`,
      data,
    } satisfies BarPickStep);
  }

  if (deep.liquidityUsd >= thin.liquidityUsd * 1.5) {
    out.push({
      kind: "fill",
      id: "pool-slippage",
      phase: "conquer",
      prompt: "You swap $5,000. Which pool moves the price less?",
      text: "The ___ pool, because it's ___.",
      options: [dexName(deep.dex), dexName(thin.dex), "deeper", "newer"],
      answer: [dexName(deep.dex), "deeper"],
      explain: "A deeper pool holds more money, so your swap is small next to it. The price slips less, and you get closer to the price you saw.",
      visual: { type: "bars", bars: liqBars([deep, thin]), note: "Liquidity: money in the pool" },
      data,
    } satisfies FillStep);
  }

  const turn = deep.volume24hUsd / deep.liquidityUsd;
  if (![1, 5].some((edge) => Math.abs(turn - edge) < 0.15 * edge)) {
    out.push({
      kind: "choice",
      id: "pool-turnover",
      phase: "conquer",
      prompt: `${dexName(deep.dex)}'s pool: how many times did its money change hands today?`,
      choices: [
        { id: "less", label: "Less than once" },
        { id: "some", label: "1 to 5 times" },
        { id: "lots", label: "More than 5 times" },
      ],
      answer: turn < 1 ? "less" : turn <= 5 ? "some" : "lots",
      explain: `${usd(deep.volume24hUsd)} ÷ ${usd(deep.liquidityUsd)} is about ${turn.toFixed(1)}. So the pool traded about ${turn.toFixed(1)} times its own size in a day, and every swap paid it a small fee.`,
      visual: {
        type: "bars",
        bars: [
          { label: "In the pool", value: deep.liquidityUsd, display: usd(deep.liquidityUsd) },
          { label: "Traded, 24h", value: deep.volume24hUsd, display: usd(deep.volume24hUsd) },
        ],
      },
      data,
    } satisfies ChoiceStep);
  }
  return out;
}

/** Trending pools that look like real trading: plain names, real liquidity, many trades. */
export function cleanTrending(pools: Pool[]): Pool[] {
  return pools.filter((p) => finite(p) && /^[\x20-\x7E]+$/.test(p.name) && p.liquidityUsd >= 10_000 && tx(p) >= 500 && p.createdAt !== null && Number.isFinite(Date.parse(p.createdAt)));
}

const ageDays = (p: Pool, now: string) => (Date.parse(now) - Date.parse(p.createdAt!)) / 86_400_000;
const ageLabel = (d: number) => (d < 1 ? "< 1 day" : Math.floor(d) === 1 ? "1 day" : `${Math.floor(d)} days`);
const n = (v: number) => v.toLocaleString("en-US");

/** Reading on-chain activity: what trending pools show about age, trades and buys vs sells. */
export function buildOnchainActivity(all: Pool[], fetchedAt: string): QuestionStep[] {
  const pools = cleanTrending(all).slice(0, 5);
  const out: QuestionStep[] = [];
  if (pools.length < 3) return out;
  const data = src("/onchain/networks/solana/trending_pools", pools.map((p) => p.name).join(","), pools.map((p) => p.name).join(", "), fetchedAt);

  if (pools.every((p) => Math.abs(ageDays(p, fetchedAt) - 30) >= 1)) {
    const young = pools.filter((p) => ageDays(p, fetchedAt) < 30).length;
    out.push({
      kind: "choice",
      id: "chain-young",
      phase: "conquer",
      prompt: "How many of these trending pools are under 30 days old?",
      choices: Array.from({ length: pools.length + 1 }, (_, k) => ({ id: String(k), label: String(k) })),
      answer: String(young),
      explain: `${young} of the ${pools.length} trending pools are brand new. Trending often means new, and a new pool has no track record yet.`,
      visual: { type: "bars", bars: pools.map((p) => ({ label: p.name.replace(" / SOL", ""), value: Math.max(0.3, ageDays(p, fetchedAt)), display: ageLabel(ageDays(p, fetchedAt)) })), note: "Pool age" },
      data,
    } satisfies ChoiceStep);
  }

  const top3 = pools.slice(0, 3);
  const ranked = [...top3].sort((a, b) => tx(b) - tx(a));
  if (tx(ranked[0]) >= tx(ranked[1]) * 1.2) {
    out.push({
      kind: "bar-pick",
      id: "chain-busiest",
      phase: "conquer",
      prompt: "Tap the busiest pool today.",
      bars: top3.map((p) => ({ label: p.name, value: tx(p), display: `${n(tx(p))} trades` })),
      answer: top3.indexOf(ranked[0]),
      explain: `${ranked[0].name} had the most trades, ${n(tx(ranked[0]))} of them. Every one of those trades is public on the blockchain for anyone to see.`,
      data,
    } satisfies BarPickStep);
  }

  const pick = pools.find((p) => Math.abs(p.buys24h - p.sells24h) / Math.max(p.buys24h, p.sells24h) >= 0.08);
  if (pick) {
    out.push({
      kind: "fill",
      id: "chain-buys-sells",
      phase: "conquer",
      prompt: `${pick.name}, last 24 hours.`,
      text: "There were more ___ than ___.",
      options: ["buys", "sells"],
      answer: pick.buys24h > pick.sells24h ? ["buys", "sells"] : ["sells", "buys"],
      explain: "This counts the number of trades, not the money in them. One big sell can outweigh many small buys.",
      visual: {
        type: "bars",
        bars: [
          { label: "Buys", value: pick.buys24h, display: n(pick.buys24h) },
          { label: "Sells", value: pick.sells24h, display: n(pick.sells24h) },
        ],
      },
      data,
    } satisfies FillStep);
  }
  return out;
}
