// Real on-chain questions for World 6 (DEX pools, reading on-chain activity),
// from CoinGecko's on-chain Solana pool data. Pure: answers come from the data.
// Pool names can be faked, so SOL/USDC pools are found by token address, and
// trending pools pass strict filters before they reach a question.
import type { ChoiceStep, DataSource, QuestionStep } from "../lesson/types";
import type { DataTable } from "../lesson/types";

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
  const byName = (xs: Pool[]) => [...xs].sort((a, b) => a.dex.localeCompare(b.dex));
  const deep = pools[0];
  const thin = pools[pools.length - 1];
  const maxLiq = deep.liquidityUsd;
  const poolTable: DataTable = {
    columns: ["SOL/USDC pool", "Liquidity", "Traded, 24h"],
    rows: pools.map((p) => ({ cells: [dexName(p.dex), usd(p.liquidityUsd), usd(p.volume24hUsd)], bar: p.liquidityUsd / maxLiq })),
    note: "Liquidity is the money sitting in the pool. Bars show liquidity.",
  };

  if (deep.liquidityUsd >= pools[1].liquidityUsd * 1.2) {
    out.push({
      kind: "choice",
      id: "pool-deepest",
      phase: "conquer",
      prompt: "SOL/USDC trades in a pool on each of these DEXs. Which pool holds the most money (liquidity) right now?",
      choices: byName(pools).map((p) => ({ id: p.dex, label: dexName(p.dex) })),
      answer: deep.dex,
      explain: `${pools.map((p) => `${dexName(p.dex)} ${usd(p.liquidityUsd)}`).join(" · ")}. Same pair, different pools: each DEX has its own.`,
      table: poolTable,
      data,
    } satisfies ChoiceStep);
  }

  if (deep.liquidityUsd >= thin.liquidityUsd * 1.5) {
    out.push({
      kind: "choice",
      id: "pool-slippage",
      phase: "conquer",
      prompt: `You swap $5,000 of USDC for SOL. Which pool should move the price less: ${dexName(deep.dex)} or ${dexName(thin.dex)}?`,
      choices: byName([deep, thin]).map((p) => ({ id: p.dex, label: dexName(p.dex) })),
      answer: deep.dex,
      explain: `${dexName(deep.dex)} holds ${usd(deep.liquidityUsd)}, ${dexName(thin.dex)} ${usd(thin.liquidityUsd)}. Your swap is a smaller bite of the deeper pool, so the price slips less. Swap apps often split a trade across pools for this reason.`,
      table: poolTable,
      data,
    } satisfies ChoiceStep);
  }

  const turn = deep.volume24hUsd / deep.liquidityUsd;
  if (![1, 5].some((edge) => Math.abs(turn - edge) < 0.15 * edge)) {
    out.push({
      kind: "choice",
      id: "pool-turnover",
      phase: "conquer",
      prompt: `The SOL/USDC pool on ${dexName(deep.dex)} holds ${usd(deep.liquidityUsd)}. How much traded through it in the last 24 hours?`,
      choices: [
        { id: "less", label: "Less than the pool holds" },
        { id: "some", label: "1 to 5 times what it holds" },
        { id: "lots", label: "More than 5 times what it holds" },
      ],
      answer: turn < 1 ? "less" : turn <= 5 ? "some" : "lots",
      explain: `${usd(deep.volume24hUsd)} traded through ${usd(deep.liquidityUsd)}: about ${turn.toFixed(1)} times. The same money is swapped back and forth, and every swap pays the pool a small fee. That's what liquidity providers earn.`,
      table: poolTable,
      data,
    } satisfies ChoiceStep);
  }
  return out;
}

/** Trending pools that look like real trading: plain names, real liquidity, many trades. */
export function cleanTrending(pools: Pool[]): Pool[] {
  return pools.filter((p) => finite(p) && /^[\x20-\x7E]+$/.test(p.name) && p.liquidityUsd >= 10_000 && tx(p) >= 500 && p.createdAt !== null && Number.isFinite(Date.parse(p.createdAt)));
}

const age = (d: number) => (d < 1 ? "under a day old" : Math.floor(d) === 1 ? "1 day old" : `${Math.floor(d)} days old`);
const ageDays = (p: Pool, now: string) => (Date.parse(now) - Date.parse(p.createdAt!)) / 86_400_000;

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
      prompt: `Of the top ${pools.length} trending Solana pools right now, how many were created in the last 30 days?`,
      choices: Array.from({ length: pools.length + 1 }, (_, n) => ({ id: String(n), label: String(n) })),
      answer: String(young),
      explain: `${pools.map((p) => `${p.name}: ${age(ageDays(p, fetchedAt))}`).join(" · ")}. Trending often means brand new, and new pools have no track record.`,
      table: { columns: ["Trending pool", "Pool age"], rows: pools.map((p) => ({ cells: [p.name, age(ageDays(p, fetchedAt))] })), note: "Age = time since the pool was created on-chain." } satisfies DataTable,
      data,
    } satisfies ChoiceStep);
  }

  const top3 = pools.slice(0, 3);
  const ranked = [...top3].sort((a, b) => tx(b) - tx(a));
  if (tx(ranked[0]) >= tx(ranked[1]) * 1.2) {
    out.push({
      kind: "choice",
      id: "chain-busiest",
      phase: "conquer",
      prompt: "Which of these trending pools had the most trades in the last 24 hours?",
      choices: top3.map((p, i) => ({ id: `p${i}`, label: `${p.name} (${dexName(p.dex)})` })),
      answer: `p${top3.indexOf(ranked[0])}`,
      explain: `${ranked.map((p) => `${p.name}: ${tx(p).toLocaleString("en-US")} trades`).join(" · ")}. Every trade is public on the blockchain, so anyone can count them.`,
      table: { columns: ["Trending pool", "Buys", "Sells", "Trades"], rows: top3.map((p) => ({ cells: [p.name, p.buys24h.toLocaleString("en-US"), p.sells24h.toLocaleString("en-US"), tx(p).toLocaleString("en-US")], bar: tx(p) / tx(ranked[0]) })), note: "Last 24 hours. Trades = buys + sells. Bars show trades." } satisfies DataTable,
      data,
    } satisfies ChoiceStep);
  }

  const pick = pools.find((p) => Math.abs(p.buys24h - p.sells24h) / Math.max(p.buys24h, p.sells24h) >= 0.08);
  if (pick) {
    out.push({
      kind: "choice",
      id: "chain-buys-sells",
      phase: "conquer",
      prompt: `In the ${pick.name} pool, were there more buys or more sells in the last 24 hours?`,
      choices: [
        { id: "buys", label: "More buys" },
        { id: "sells", label: "More sells" },
      ],
      answer: pick.buys24h > pick.sells24h ? "buys" : "sells",
      explain: `${pick.buys24h.toLocaleString("en-US")} buys and ${pick.sells24h.toLocaleString("en-US")} sells. This counts trades, not money: one big sell can outweigh many small buys, and bots can fake activity. It's a clue, not a signal to trade.`,
      table: { columns: [pick.name, "Last 24h"], rows: [{ cells: ["Buys", pick.buys24h.toLocaleString("en-US")], bar: pick.buys24h / Math.max(pick.buys24h, pick.sells24h) }, { cells: ["Sells", pick.sells24h.toLocaleString("en-US")], bar: pick.sells24h / Math.max(pick.buys24h, pick.sells24h) }] } satisfies DataTable,
      data,
    } satisfies ChoiceStep);
  }
  return out;
}
