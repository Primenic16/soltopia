// Topic-matched real-data questions for World 2 (Wallets and Safety) and
// World 6 (Solana and On-chain). Pure: every answer comes from the CoinGecko
// data passed in, and a question is skipped when the data doesn't give a
// clear, fair answer. Nothing here invents a number.
import type { BarPickStep, ChoiceStep, DataSource, FillStep, MatchStep, OrderStep, QuestionStep, Visual } from "../lesson/types";
import { fmtPct } from "./candles.ts";
import type { DataTable } from "../lesson/types";
/** Bar length 0..1 relative to the biggest value. */
const rel = (v: number, all: number[]) => { const m = Math.max(...all.map(Math.abs)); return m > 0 ? Math.abs(v) / m : 0; };

const src = (endpoint: string, coin: string, coinName: string, fetchedAt: string): DataSource => ({ provider: "CoinGecko", endpoint, coin, coinName, fetchedAt });
const big = (v: number) => (v >= 1e12 ? `$${(v / 1e12).toFixed(2)} trillion` : v >= 1e9 ? `$${(v / 1e9).toFixed(1)} billion` : `$${(v / 1e6).toFixed(0)} million`);
/** Rotate a list by k, so the right answer isn't always in the same slot. */
const rotate = <T,>(xs: T[], k: number) => (xs.length ? xs.map((_, i) => xs[(i + k) % xs.length]) : xs);
/** A stable small number from a string (e.g. today's date or an address). */
const seed = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

// ---------- token addresses per network: /coins/{id} detail_platforms ----------

export type CoinPlatforms = { id: string; name: string; symbol: string; platforms: Record<string, string> };

export const NETWORK_NAME: Record<string, string> = {
  solana: "Solana",
  ethereum: "Ethereum",
  base: "Base",
  "arbitrum-one": "Arbitrum",
  "polygon-pos": "Polygon",
  "optimistic-ethereum": "Optimism",
  avalanche: "Avalanche",
  "binance-smart-chain": "BNB Chain",
};
const EVM_PREFERRED = ["ethereum", "base", "arbitrum-one", "polygon-pos"];
export const isEvmAddress = (a: string) => /^0x[0-9a-fA-F]{40}$/.test(a);
export const isSolanaAddress = (a: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a);
const short = (a: string) => (a.length > 14 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a);
const netName = (id: string) => NETWORK_NAME[id] ?? id;

function evmPair(c: CoinPlatforms) {
  return EVM_PREFERRED.filter((n) => c.platforms[n] && isEvmAddress(c.platforms[n])).slice(0, 2);
}

/** Real wallets lesson: which network does an address belong to? */
export function buildNetworkCheck(c: CoinPlatforms, fetchedAt: string): QuestionStep[] {
  const out: QuestionStep[] = [];
  const data = src(`/coins/${c.id}`, c.id, c.name, fetchedAt);
  const sol = c.platforms.solana;
  const evm = evmPair(c);

  if (sol && isSolanaAddress(sol) && evm.length === 2) {
    const opts = rotate([{ id: "solana", label: short(sol) }, ...evm.map((n) => ({ id: n, label: short(c.platforms[n]) }))], seed(sol) % 3);
    void opts;
    out.push({
      kind: "match", id: "net-which-solana", phase: "conquer",
      prompt: `Real ${c.name} addresses. Match each to its kind of network.`,
      pairs: [{ left: short(sol), right: "Solana" }, { left: short(c.platforms[evm[0]]), right: "EVM (0x)" }],
      explain: `The address with no 0x is the Solana one. The one that starts with 0x is an EVM address, here on ${netName(evm[0])}.`,
      data,
    } satisfies MatchStep);
  }

  if (evm.length >= 1) {
    const n = evm[evm.length - 1];
    out.push({
      kind: "choice", id: "net-0x-family", phase: "conquer",
      prompt: `${short(c.platforms[n])}: what kind of network?`,
      choices: [
        { id: "evm", label: "An EVM network, like Ethereum or Base" },
        { id: "solana", label: "Solana" },
        { id: "bitcoin", label: "Bitcoin" },
      ],
      answer: "evm",
      explain: `It starts with 0x, so it is an EVM address. This one is ${c.name} on ${netName(n)}.`,
      data,
    } satisfies ChoiceStep);
  }

  const nets = Object.keys(c.platforms);
  if (nets.length >= 1) {
    const bucket = nets.length === 1 ? "one" : nets.length <= 5 ? "few" : "many";
    const named = nets.slice(0, 6).map(netName).join(", ");
    out.push({
      kind: "choice", id: "net-count", phase: "conquer",
      prompt: `${c.name}: on how many networks?`,
      choices: [
        { id: "one", label: "Just 1" },
        { id: "few", label: "2 to 5" },
        { id: "many", label: "More than 5" },
      ],
      answer: bucket,
      explain: `This token lives on ${nets.length} networks${nets.length > 6 ? "" : `: ${named}`}. On each one it has a different address, so always use the address for your network.`,
      table: { columns: ["Network", "Token address"], rows: nets.slice(0, 8).map((n) => ({ cells: [netName(n), short(c.platforms[n])] })), note: nets.length > 8 ? `First 8 shown, plus ${nets.length - 8} more networks on CoinGecko.` : `Every ${c.name} token address listed on CoinGecko.` } satisfies DataTable,
      data,
    } satisfies ChoiceStep);
  }
  return out;
}

/** Change one character in the middle of an address, to make a look-alike for a spot-the-fake question. */
function lookalike(a: string, k: number): string {
  const hex = isEvmAddress(a);
  const pool = hex ? "0123456789abcdef" : "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  const i = hex ? 2 + (k % 4) : k % 4; // inside the first 6 shown characters
  const cur = a[i];
  const at = Math.max(0, pool.indexOf(cur));
  let next = pool[(at + 3 + k) % pool.length];
  if (next === cur) next = pool[(pool.indexOf(next) + 1) % pool.length];
  return a.slice(0, i) + next + a.slice(i + 1);
}

/** Sending lessons and Solana tokens: one coin, one address per network; check every character. */
export function buildTokenAddress(c: CoinPlatforms, fetchedAt: string): QuestionStep[] {
  const out: QuestionStep[] = [];
  const data = src(`/coins/${c.id}`, c.id, c.name, fetchedAt);
  const evm = evmPair(c);
  const sol = c.platforms.solana;

  if (evm.length === 2 && c.platforms[evm[0]].toLowerCase() !== c.platforms[evm[1]].toLowerCase()) {
    const [a, b] = evm;
    out.push({
      kind: "fill", id: "addr-different", phase: "conquer",
      prompt: `${c.name}'s token address: ${netName(a)} ${short(c.platforms[a])} · ${netName(b)} ${short(c.platforms[b])}`,
      text: "On each network, the token has ___ token address.",
      options: ["its own", "the same"],
      answer: ["its own"],
      explain: "A token's own address (its contract) is different on each network. Your wallet address is a different thing: on EVM networks it stays the same. You always send to a wallet address, never to a token's address.",
      data,
    } satisfies FillStep);
  }

  if (sol && isSolanaAddress(sol)) {
    out.push({
      kind: "choice", id: "addr-pick-network", phase: "conquer",
      prompt: `${c.name}'s token address ${short(sol)}. Which network is it on?`,
      choices: rotate([{ id: "solana", label: "Solana" }, { id: "ethereum", label: "Ethereum" }, { id: "base", label: "Base" }], seed(sol) % 3),
      answer: "solana",
      explain: "It has no 0x, so it is a Solana address. A token address proves which token is real, but you still send to a wallet address on the matching network. The wrong network can lose the funds.",
      data,
    } satisfies ChoiceStep);
  }

  const target = c.platforms.ethereum && isEvmAddress(c.platforms.ethereum) ? { net: "ethereum", a: c.platforms.ethereum } : sol && isSolanaAddress(sol) ? { net: "solana", a: sol } : null;
  if (target) {
    const k = seed(target.a);
    const show = (a: string) => `${a.slice(0, 8)}…${a.slice(-6)}`;
    const fakes = [lookalike(target.a, k), lookalike(target.a, k + 1)].filter((f) => show(f) !== show(target.a));
    if (fakes.length === 2 && show(fakes[0]) !== show(fakes[1])) {
      out.push({
        kind: "choice", id: "addr-lookalike", phase: "conquer",
        prompt: `Real: ${target.a.slice(0, 8)} … ${target.a.slice(-6)}. Spot it. Two are fakes.`,
        choices: rotate([{ id: "real", label: show(target.a) }, { id: "f1", label: show(fakes[0]) }, { id: "f2", label: show(fakes[1]) }], k % 3),
        answer: "real",
        explain: "The fake addresses differ by just one character. Scammers count on you not looking closely, so always check the start and the end of an address.",
        data,
      } satisfies ChoiceStep);
    }
  }
  return out;
}

// ---------- exchanges: /exchanges ----------

export type ExchangeRow = { id: string; name: string; year_established: number | null; trade_volume_24h_btc: number | null };

/** Exchanges and custody lessons. `day` (YYYY-MM-DD) picks which three exchanges to compare today. */
export function buildExchangeCheck(all: ExchangeRow[], fetchedAt: string, day: string): QuestionStep[] {
  const rows = all.filter((r) => r.name && Number.isFinite(r.trade_volume_24h_btc ?? NaN) && (r.trade_volume_24h_btc ?? 0) > 0).slice(0, 10);
  if (rows.length < 3) return [];
  const out: QuestionStep[] = [];
  const k = seed(day) % rows.length;
  const three = [0, 3, 6].map((i) => rows[(k + i) % rows.length]).filter((r, i, xs) => xs.indexOf(r) === i);
  if (three.length < 3) return [];
  const data = src("/exchanges", three.map((r) => r.id).join(","), three.map((r) => r.name).join(", "), fetchedAt);
  const vols = three.map((r) => r.trade_volume_24h_btc!);
  void vols;

  const byVol = [...three].sort((a, b) => b.trade_volume_24h_btc! - a.trade_volume_24h_btc!);
  if (byVol[0].trade_volume_24h_btc! >= byVol[1].trade_volume_24h_btc! * 1.1) {
    out.push({
      kind: "bar-pick", id: "ex-volume", phase: "conquer",
      prompt: "Tap the busiest exchange today.",
      bars: three.map((r) => ({ label: r.name, value: r.trade_volume_24h_btc!, display: `${Math.round(r.trade_volume_24h_btc!).toLocaleString("en-US")} BTC` })),
      answer: three.indexOf(byVol[0]),
      explain: "The exchange with more volume has more people trading. That usually makes it easier to buy and sell close to the price you see.",
      data,
    } satisfies BarPickStep);
  }

  const dated = three.filter((r) => Number.isFinite(r.year_established ?? NaN));
  if (dated.length === 3) {
    const byAge = [...dated].sort((a, b) => a.year_established! - b.year_established!);
    if (byAge[0].year_established! < byAge[1].year_established! && byAge[1].year_established! < byAge[2].year_established!) {
      out.push({
        kind: "order", id: "ex-oldest", phase: "conquer",
        prompt: "Oldest exchange first (year founded shown).",
        items: byAge.map((r) => `${r.name} (founded ${r.year_established})`),
        ends: ["Oldest", "Newest"],
        explain: `They were founded in this order: ${byAge.map((r) => `${r.name} (${r.year_established})`).join(", ")}. Old or new, an exchange still holds the keys to your coins.`,
        data,
      } satisfies OrderStep);
    }
  }

  const ex = three[0];
  out.push({
    kind: "fill", id: "ex-custody", phase: "conquer",
    prompt: "Who holds the keys?",
    text: `Coins on ${ex.name}: ___ holds the keys. Coins in your own wallet: ___ hold them.`,
    options: [ex.name, "you"],
    answer: [ex.name, "you"],
    explain: "On an exchange account, the exchange holds your keys, which is called custody. In your own wallet you hold the keys yourself, which is called self-custody.",
    data,
  } satisfies FillStep);
  return out;
}

// ---------- look-alike tickers: /search ----------

export type SearchCoin = { id: string; name: string; symbol: string; market_cap_rank: number | null };

/** Scams and fake tokens: many coins share a famous name or ticker. */
export function buildTickerCheck(query: string, results: SearchCoin[], fetchedAt: string): QuestionStep[] {
  const out: QuestionStep[] = [];
  const named = results.filter((r) => r.name.toLowerCase().includes(query.toLowerCase()) || r.symbol.toLowerCase().includes(query.toLowerCase()));
  const ranked = named.filter((r) => r.market_cap_rank !== null);
  if (ranked.length === 0) return out;
  const top = [...ranked].sort((a, b) => a.market_cap_rank! - b.market_cap_rank!)[0];
  const sym = top.symbol.toUpperCase();
  const same = results.filter((r) => r.symbol.toUpperCase() === sym);
  const data = src(`/search?query=${query}`, top.id, top.name, fetchedAt);
  const others2 = ranked.filter((r) => r.id !== top.id).slice(0, 2);
  const shown = [...new Set([top, ...others2, ...same, ...results])].slice(0, Math.max(8, 1 + others2.length + same.length));
  shown.sort((a, b) => (a.market_cap_rank ?? 1e9) - (b.market_cap_rank ?? 1e9));
  const tickTable: DataTable = {
    columns: ["Coin", "Ticker", "Rank"],
    rows: shown.map((r) => ({ cells: [r.name, r.symbol.toUpperCase(), r.market_cap_rank ? `#${r.market_cap_rank}` : "unranked"] })),
    note: `CoinGecko search for "${query}": ${results.length >= 25 ? "25 or more" : results.length} results, ${shown.length} shown. Rank is by market cap; #1 is the biggest.`,
  };

  if (same.length >= 2) {
    out.push({
      kind: "choice", id: "tick-count", phase: "conquer",
      prompt: `How many coins use the ticker ${sym}?`,
      choices: [
        { id: "one", label: "Just one" },
        { id: "more", label: "More than one" },
      ],
      answer: "more",
      explain: `${same.length} different coins use the ticker ${sym}. A ticker isn't unique, so check the token address, not just the ticker.`,
      table: tickTable,
      data,
    } satisfies ChoiceStep);
  }

  const others = ranked.filter((r) => r.id !== top.id).slice(0, 2);
  if (others.length === 2) {
    const opts = rotate([top, ...others].map((r) => ({ id: r.id, label: `${r.name} (${r.symbol.toUpperCase()})` })), seed(fetchedAt.slice(0, 10)) % 3);
    out.push({
      kind: "choice", id: "tick-original", phase: "conquer",
      prompt: "Which one has the biggest market cap (best rank)?",
      choices: opts, answer: top.id,
      explain: `${top.name} is #${top.market_cap_rank}. Copycats borrow famous names, so check the token address too.`,
      table: tickTable,
      data,
    } satisfies ChoiceStep);
  }

  out.push({
    kind: "match", id: "tick-safe", phase: "conquer",
    prompt: `A DM says "${sym} is pumping!" Match each clue.`,
    pairs: [
      { left: "Token (contract or mint) address", right: "Proves the token" },
      { left: "Ticker", right: "Easy to copy" },
      { left: "Unasked DM", right: "Warning sign" },
    ],
    explain: "Names and tickers can be copied by anyone. Only the token address, called the contract or the mint on Solana, proves which token it really is.",
    data,
  } satisfies MatchStep);
  return out;
}

// ---------- hype: /coins/markets?category=… ----------

export type HypeRow = { id: string; name: string; market_cap: number; ath_change_percentage: number | null; price_change_percentage_7d_in_currency: number | null };

const athBucket = (v: number) => (v > -25 ? "near" : v > -75 ? "mid" : "far");

/** Too good to be true and memecoins: how far hyped coins fell from their peak, and how hard they swing. */
export function buildHypeCheck(all: HypeRow[], categoryName: string, category: string, fetchedAt: string): QuestionStep[] {
  const rows = all.filter((r) => r.market_cap > 0 && Number.isFinite(r.ath_change_percentage ?? NaN)).sort((a, b) => b.market_cap - a.market_cap).slice(0, 5);
  if (rows.length < 3) return [];
  const out: QuestionStep[] = [];
  const data = src(`/coins/markets?category=${category}`, rows.map((r) => r.id).join(","), rows.map((r) => r.name).join(", "), fetchedAt);

  const dropViz: Visual = { type: "bars", bars: rows.map((r) => ({ label: r.name, value: r.ath_change_percentage!, display: `${r.ath_change_percentage!.toFixed(0)}%` })), note: "Below the all-time high" };
  const lead = rows[0];
  const ath = lead.ath_change_percentage!;
  const nearEdge = [-25, -75].some((edge) => Math.abs(ath - edge) < 3);
  if (!nearEdge) {
    out.push({
      kind: "choice", id: "hype-ath", phase: "conquer",
      prompt: `${lead.name}: how far below its peak?`,
      choices: [
        { id: "near", label: "Less than 25% below" },
        { id: "mid", label: "25% to 75% below" },
        { id: "far", label: "More than 75% below" },
      ],
      answer: athBucket(ath),
      explain: `It is ${Math.abs(ath).toFixed(1)}% below its all-time high. Buying at the peak of the hype can mean a long way down.`,
      visual: { type: "bars", bars: [{ label: lead.name, value: ath, display: `${ath.toFixed(1)}%` }, { label: "Peak", value: 0, display: "0%" }], note: "Below the all-time high" },
      data,
    } satisfies ChoiceStep);
  }

  const four = rows.slice(0, 4);
  const far = four.filter((r) => r.ath_change_percentage! <= -75).length;
  if (four.length === 4 && four.every((r) => Math.abs(r.ath_change_percentage! + 75) >= 2)) {
    out.push({
      kind: "choice", id: "hype-far-count", phase: "conquer",
      prompt: "How many are more than 75% below their peak?",
      choices: [0, 1, 2, 3, 4].map((n) => ({ id: String(n), label: String(n) })),
      answer: String(far),
      explain: `${far} of the 4 coins are more than 75% below their peak. Hype fades, and many hyped coins never return to their highs.`,
      visual: { ...dropViz, bars: dropViz.bars.slice(0, 4) },
      data,
    } satisfies ChoiceStep);
  }

  const moved = rows.filter((r) => Number.isFinite(r.price_change_percentage_7d_in_currency ?? NaN)).slice(0, 3);
  if (moved.length === 3) {
    const byMove = [...moved].sort((a, b) => Math.abs(b.price_change_percentage_7d_in_currency!) - Math.abs(a.price_change_percentage_7d_in_currency!));
    if (Math.abs(byMove[0].price_change_percentage_7d_in_currency!) >= Math.abs(byMove[1].price_change_percentage_7d_in_currency!) * 1.2) {
      out.push({
        kind: "bar-pick", id: "hype-7d", phase: "conquer",
        prompt: "Tap the biggest 7-day swing, up or down.",
        bars: moved.map((r) => ({ label: r.name, value: r.price_change_percentage_7d_in_currency!, display: fmtPct(r.price_change_percentage_7d_in_currency!) })),
        answer: moved.indexOf(byMove[0]),
        explain: `Swings like this have been common for ${categoryName} coins in the past. This is past data, not a promise about what happens next.`,
        data,
      } satisfies BarPickStep);
    }
  }
  return out;
}

// ---------- categories: /coins/categories ----------

export type CategoryRow = { id: string; name: string; market_cap: number | null; volume_24h: number | null };

/** Which categories each lesson compares. Every pair is answered from today's data. */
export const CATEGORY_FOCUS: Record<string, { pairs: [string, string][]; share?: [string, string] }> = {
  defi: { pairs: [["decentralized-finance-defi", "stablecoins"], ["decentralized-exchange", "non-fungible-tokens-nft"]] },
  nft: { pairs: [["non-fungible-tokens-nft", "meme-token"], ["non-fungible-tokens-nft", "decentralized-exchange"]] },
  ecosystem: { pairs: [["stablecoins", "decentralized-finance-defi"], ["meme-token", "decentralized-exchange"]], share: ["solana-meme-coins", "meme-token"] },
  staking: { pairs: [["liquid-staking", "non-fungible-tokens-nft"]], share: ["liquid-staking", "decentralized-finance-defi"] },
};

export function buildCategorySize(all: CategoryRow[], focus: string, fetchedAt: string): QuestionStep[] {
  const f = CATEGORY_FOCUS[focus];
  if (!f) return [];
  const get = (id: string) => all.find((c) => c.id === id && (c.market_cap ?? 0) > 0);
  const out: QuestionStep[] = [];

  f.pairs.forEach(([a, b], i) => {
    const A = get(a);
    const B = get(b);
    if (!A || !B) return;
    const [hi, lo] = A.market_cap! >= B.market_cap! ? [A, B] : [B, A];
    if (hi.market_cap! < lo.market_cap! * 1.1) return;
    const fills: FillStep | null =
      i === 0
        ? {
            kind: "fill", id: `cat-bigger-${i}`, phase: "conquer",
            prompt: "Total market cap, right now.",
            text: `${A.name} is ___ than ${B.name}.`,
            options: ["bigger", "smaller"],
            answer: [hi === A ? "bigger" : "smaller"],
            explain: `${hi.name} is worth ${big(hi.market_cap!)} and ${lo.name} is worth ${big(lo.market_cap!)}. So ${hi.name} is about ${(hi.market_cap! / lo.market_cap!).toFixed(1)} times bigger.`,
            visual: { type: "bars", bars: [A, B].map((x) => ({ label: x.name, value: x.market_cap!, display: big(x.market_cap!) })), note: "Total market cap" },
            data: src("/coins/categories", `${A.id},${B.id}`, `${A.name}, ${B.name}`, fetchedAt),
          }
        : null;
    if (fills) {
      out.push(fills);
      return;
    }
    out.push({
      kind: "bar-pick", id: `cat-bigger-${i}`, phase: "conquer",
      prompt: "Tap the bigger category.",
      bars: [A, B].map((x) => ({ label: x.name, value: x.market_cap!, display: big(x.market_cap!) })),
      answer: hi === A ? 0 : 1,
      explain: `Divide the bigger market cap by the smaller one, and you get about ${(hi.market_cap! / lo.market_cap!).toFixed(1)}. So it is about ${(hi.market_cap! / lo.market_cap!).toFixed(1)} times bigger.`,
      data: src("/coins/categories", `${A.id},${B.id}`, `${A.name}, ${B.name}`, fetchedAt),
    } satisfies BarPickStep);
  });

  if (f.share) {
    const P = get(f.share[0]);
    const W = get(f.share[1]);
    if (P && W && P.market_cap! < W.market_cap!) {
      const pct = (P.market_cap! / W.market_cap!) * 100;
      if (![10, 50].some((edge) => Math.abs(pct - edge) < 1.5)) {
        out.push({
          kind: "choice", id: "cat-share", phase: "conquer",
          prompt: `${P.name}: what share of all ${W.name}?`,
          choices: [
            { id: "small", label: "Less than 10%" },
            { id: "mid", label: "10% to 50%" },
            { id: "large", label: "More than 50%" },
          ],
          answer: pct < 10 ? "small" : pct <= 50 ? "mid" : "large",
          explain: `${P.name} is worth ${big(P.market_cap!)} out of ${big(W.market_cap!)} for the whole group, which is ${pct.toFixed(1)}%.`,
          visual: { type: "bars", bars: [W, P].map((x) => ({ label: x.name, value: x.market_cap!, display: big(x.market_cap!) })), note: "Total market cap" },
          data: src("/coins/categories", `${P.id},${W.id}`, `${P.name}, ${W.name}`, fetchedAt),
        } satisfies ChoiceStep);
      }
    }
  }
  return out;
}
