// Real-data "Conquer" questions for World 1 (Crypto Basics), all built from one
// CoinGecko /coins/markets read. Pure: answers come from the data, and a
// question is skipped when the data doesn't give a clear, fair answer.
import type { ChoiceStep, DataSource, DataTable, QuestionStep } from "../lesson/types";
import { fmtPct, fmtPrice } from "./candles.ts";

export type BasicsRow = {
  id: string;
  name: string;
  symbol: string;
  current_price: number;
  market_cap: number;
  price_change_percentage_24h: number | null;
  market_cap_rank: number | null;
  circulating_supply: number | null;
  max_supply: number | null;
};

/** The coins World 1 talks about: three big blockchains and two dollar stablecoins. */
export const BASICS_COINS = ["bitcoin", "ethereum", "solana", "usd-coin", "tether"];
const STABLES = ["usd-coin", "tether"];

const src = (rows: BasicsRow[], fetchedAt: string): DataSource => ({
  provider: "CoinGecko",
  endpoint: "/coins/markets",
  coin: rows.map((r) => r.id).join(","),
  coinName: rows.map((r) => r.name).join(", "),
  fetchedAt,
});
const one = (r: BasicsRow, fetchedAt: string) => src([r], fetchedAt);
const usd = (v: number) => `$${fmtPrice(v)}`;
const big = (v: number) =>
  v >= 1e12 ? `$${(v / 1e12).toFixed(2)} trillion` : v >= 1e9 ? `$${(v / 1e9).toFixed(1)} billion` : `$${(v / 1e6).toFixed(0)} million`;
const trim = (s: string) => s.replace(/\.?0+$/, "");
const count = (v: number) => (v >= 1e9 ? `${trim((v / 1e9).toFixed(2))} billion` : `${trim((v / 1e6).toFixed(2))} million`);
const valid = (rows: BasicsRow[]) => rows.filter((r) => Number.isFinite(r.current_price) && r.current_price > 0 && Number.isFinite(r.market_cap) && r.market_cap > 0);
const find = (rows: BasicsRow[], id: string) => rows.find((r) => r.id === id);
/** Bar length 0..1 relative to the biggest value. */
const rel = (v: number, all: number[]) => { const m = Math.max(...all.map(Math.abs)); return m > 0 ? Math.abs(v) / m : 0; };

/**
 * Four options a power of ten apart, so only one is plausible. The list is
 * rotated by a value from the data so the right one isn't always in the same slot.
 */
function numberChoices(truth: number, fmt: (v: number) => string) {
  const shift = Math.floor(truth * 100) % 4; // 0..3 right answer slot
  const factors = [0, 1, 2, 3].map((i) => 10 ** (i - shift));
  const opts = factors.map((f, i) => ({ id: `o${i}`, label: fmt(truth * f), right: f === 1 }));
  return { choices: opts.map(({ id, label }) => ({ id, label })), answer: opts.find((o) => o.right)!.id };
}

/** Missions 1, 2, 4, 6: what crypto is worth and which is biggest. */
export function buildCoinRanking(all: BasicsRow[], fetchedAt: string): QuestionStep[] {
  const rows = valid(all);
  const out: QuestionStep[] = [];
  const btc = find(rows, "bitcoin");

  // 1. Price in dollars: 0.01 BTC.
  if (btc) {
    const { choices, answer } = numberChoices(btc.current_price * 0.01, usd);
    out.push({
      kind: "choice",
      id: "rank-btc-slice",
      phase: "conquer",
      prompt: `Live check: 1 Bitcoin costs ${usd(btc.current_price)} right now. You don't have to buy a whole one. What is 0.01 BTC worth?`,
      choices,
      answer,
      explain: `0.01 × ${usd(btc.current_price)} = ${usd(btc.current_price * 0.01)}. Crypto splits into tiny pieces, like cents in a dollar.`,
      data: one(btc, fetchedAt),
    } satisfies ChoiceStep);
  }

  // 2. Biggest by market cap among the three blockchains.
  const chains = rows.filter((r) => !STABLES.includes(r.id));
  if (chains.length >= 3) {
    const byCap = [...chains].sort((a, b) => b.market_cap - a.market_cap);
    if (byCap[0].market_cap >= byCap[1].market_cap * 1.1) {
      out.push({
        kind: "choice",
        id: "rank-biggest",
        phase: "conquer",
        prompt: "Which of these has the biggest total value (market cap) right now?",
        choices: chains.map((r) => ({ id: r.id, label: r.name })),
        answer: byCap[0].id,
        explain: `${byCap.map((r) => `${r.name} ${big(r.market_cap)}`).join(" · ")}. Market cap is the price of one coin times how many coins exist.`,
        table: { columns: ["Coin", "Price", "Market cap"], rows: chains.map((r) => ({ cells: [r.name, usd(r.current_price), big(r.market_cap)], bar: rel(r.market_cap, chains.map((x) => x.market_cap)) })), note: "Bars show market cap." } satisfies DataTable,
        data: src(chains, fetchedAt),
      } satisfies ChoiceStep);
    }
  }

  // 3. A $1 coin can outrank a pricier one: price alone misleads.
  const stable = rows.filter((r) => STABLES.includes(r.id)).sort((a, b) => b.market_cap - a.market_cap)[0];
  const sol = find(rows, "solana");
  if (stable && sol && sol.current_price > stable.current_price * 5) {
    const bigger = stable.market_cap > sol.market_cap ? stable : sol;
    const ratio = Math.max(stable.market_cap, sol.market_cap) / Math.min(stable.market_cap, sol.market_cap);
    if (ratio >= 1.1) {
      out.push({
        kind: "choice",
        id: "rank-price-vs-cap",
        phase: "conquer",
        prompt: `One ${sol.name} costs ${usd(sol.current_price)}. One ${stable.name} costs about ${usd(stable.current_price)}. Which has the bigger market cap?`,
        choices: [
          { id: sol.id, label: sol.name },
          { id: stable.id, label: stable.name },
        ],
        answer: bigger.id,
        explain: `${sol.name}: ${big(sol.market_cap)}. ${stable.name}: ${big(stable.market_cap)}. ${bigger === stable ? "A cheap coin can still be huge if there are lots of them. Price alone doesn't tell you size." : "Here the pricier coin is also bigger, but always check supply too: price alone doesn't tell you size."}`,
        table: { columns: ["Coin", "Price", "Coins in circulation"], rows: [sol, stable].map((r) => ({ cells: [r.name, usd(r.current_price), r.circulating_supply ? count(r.circulating_supply) : "not listed"] })), note: "Market cap = price × coins in circulation." } satisfies DataTable,
        data: src([sol, stable], fetchedAt),
      } satisfies ChoiceStep);
    }
  }
  return out;
}

/** Missions 5 and 9: fixed supply and market cap = price × supply. */
export function buildSupplyCheck(all: BasicsRow[], fetchedAt: string): QuestionStep[] {
  const rows = valid(all);
  const out: QuestionStep[] = [];
  const btc = find(rows, "bitcoin");

  // 1. Share of the 21 million Bitcoin already out.
  if (btc?.circulating_supply && btc.max_supply) {
    const share = (btc.circulating_supply / btc.max_supply) * 100;
    const buckets = [
      { id: "lt50", label: "Less than half", lo: 0, hi: 50 },
      { id: "50to80", label: "Between half and 80%", lo: 50, hi: 80 },
      { id: "80to99", label: "Between 80% and 99%", lo: 80, hi: 99 },
      { id: "all", label: "All of it", lo: 99.999, hi: 101 },
    ];
    const hit = buckets.find((b) => share >= b.lo && share < b.hi);
    // Skip when the share sits right on a bucket edge.
    if (hit && buckets.every((b) => Math.abs(share - b.lo) > 0.5 && Math.abs(share - b.hi) > 0.5)) {
      out.push({
        kind: "choice",
        id: "supply-btc-share",
        phase: "conquer",
        prompt: `There will only ever be ${count(btc.max_supply)} Bitcoin. How much of that is already in circulation?`,
        choices: buckets.map(({ id, label }) => ({ id, label })),
        answer: hit.id,
        explain: `${count(btc.circulating_supply)} of ${count(btc.max_supply)} are out: ${share.toFixed(1)}%. New Bitcoin keeps arriving more and more slowly until the cap is reached.`,
        table: { columns: ["Bitcoin", "Coins"], rows: [{ cells: ["In circulation", count(btc.circulating_supply!)], bar: btc.circulating_supply! / btc.max_supply! }, { cells: ["Maximum ever", count(btc.max_supply!)], bar: 1 }] } satisfies DataTable,
        data: one(btc, fetchedAt),
      } satisfies ChoiceStep);
    }
  }

  // 2. Which has a hard cap on supply?
  const chains = rows.filter((r) => !STABLES.includes(r.id));
  const capped = chains.filter((r) => r.max_supply);
  if (chains.length >= 2 && capped.length === 1) {
    out.push({
      kind: "choice",
      id: "supply-capped",
      phase: "conquer",
      prompt: "According to CoinGecko, which of these has a fixed maximum supply?",
      choices: chains.map((r) => ({ id: r.id, label: r.name })),
      answer: capped[0].id,
      explain: `${capped[0].name} is capped at ${count(capped[0].max_supply!)} coins. ${chains
        .filter((r) => r !== capped[0])
        .map((r) => r.name)
        .join(" and ")} have no fixed maximum listed.`,
      table: { columns: ["Coin", "In circulation", "Maximum supply"], rows: chains.map((r) => ({ cells: [r.name, r.circulating_supply ? count(r.circulating_supply) : "not listed", r.max_supply ? count(r.max_supply) : "none listed"] })) } satisfies DataTable,
      data: src(chains, fetchedAt),
    } satisfies ChoiceStep);
  }

  // 3. Market cap = price × circulating supply, for Solana.
  const sol = find(rows, "solana");
  if (sol?.circulating_supply) {
    const truth = sol.current_price * sol.circulating_supply;
    // Only ask if CoinGecko's own market cap agrees with the formula (within 3%).
    if (Math.abs(truth - sol.market_cap) / sol.market_cap < 0.03) {
      const { choices, answer } = numberChoices(sol.market_cap, big);
      out.push({
        kind: "choice",
        id: "supply-cap-math",
        phase: "conquer",
        prompt: `Solana costs ${usd(sol.current_price)} and about ${count(sol.circulating_supply)} SOL are in circulation. Roughly what is its market cap?`,
        choices,
        answer,
        explain: `${usd(sol.current_price)} × ${count(sol.circulating_supply)} ≈ ${big(sol.market_cap)}, which is what CoinGecko lists.`,
        data: one(sol, fetchedAt),
      } satisfies ChoiceStep);
    }
  }
  return out;
}

/** Mission 8: stablecoins stay near $1; other coins move. */
export function buildStablecoinPeg(all: BasicsRow[], fetchedAt: string): QuestionStep[] {
  const rows = valid(all);
  const out: QuestionStep[] = [];
  const usdc = find(rows, "usd-coin");

  // 1. Is USDC within one cent of $1?
  if (usdc) {
    const off = Math.abs(usdc.current_price - 1);
    if (off < 0.008 || off > 0.012) {
      const near = off < 0.01;
      out.push({
        kind: "choice",
        id: "peg-usdc",
        phase: "conquer",
        prompt: `USDC is a stablecoin meant to stay at $1. It's at ${usd(usdc.current_price)} right now. Is that within one cent of $1?`,
        choices: [
          { id: "yes", label: "Yes, it's holding its $1 peg" },
          { id: "no", label: "No, it's more than a cent away" },
        ],
        answer: near ? "yes" : "no",
        explain: near
          ? `It's ${usd(Math.abs(usdc.current_price - 1))} away from $1. That's the whole point of a stablecoin.`
          : `It's ${usd(off)} away from $1. Stablecoins aim for $1 but can slip; that's a risk to know about.`,
        data: one(usdc, fetchedAt),
      } satisfies ChoiceStep);
    }
  }

  // 2. Which one is the stablecoin? Answer from the data: price near $1 and the smallest move.
  const sol = find(rows, "solana");
  const eth = find(rows, "ethereum");
  const stable = usdc ?? find(rows, "tether");
  if (sol && eth && stable && Math.abs(stable.current_price - 1) < 0.02) {
    const opts = [sol, stable, eth];
    out.push({
      kind: "choice",
      id: "peg-which",
      phase: "conquer",
      prompt: `Live prices: ${opts.map((r) => `${r.symbol.toUpperCase()} ${usd(r.current_price)}`).join(" · ")}. Which one is the stablecoin?`,
      choices: opts.map((r) => ({ id: r.id, label: r.name })),
      answer: stable.id,
      explain: `${stable.name} sits right at about $1, by design. ${sol.name} and ${eth.name} float with buyers and sellers.`,
      data: src(opts, fetchedAt),
    } satisfies ChoiceStep);
  }

  // 3. Which moved less in 24h?
  if (stable && sol && stable.price_change_percentage_24h !== null && sol.price_change_percentage_24h !== null) {
    const s = Math.abs(stable.price_change_percentage_24h), v = Math.abs(sol.price_change_percentage_24h);
    if (v >= s + 0.3) {
      out.push({
        kind: "choice",
        id: "peg-calmer",
        phase: "conquer",
        prompt: `Over the last 24 hours, which moved less: ${sol.name} or ${stable.name}?`,
        choices: [
          { id: sol.id, label: sol.name },
          { id: stable.id, label: stable.name },
        ],
        answer: stable.id,
        explain: `${sol.name} ${fmtPct(sol.price_change_percentage_24h)}, ${stable.name} ${fmtPct(stable.price_change_percentage_24h)}. Stablecoins are built not to move; most crypto moves a lot.`,
        table: { columns: ["Coin", "Price", "24h change"], rows: [sol, stable].map((r) => ({ cells: [r.name, usd(r.current_price), fmtPct(r.price_change_percentage_24h!)], bar: rel(r.price_change_percentage_24h!, [sol.price_change_percentage_24h!, stable.price_change_percentage_24h!]) })), note: "Bars show the size of the move." } satisfies DataTable,
        data: src([sol, stable], fetchedAt),
      } satisfies ChoiceStep);
    }
  }
  return out;
}
