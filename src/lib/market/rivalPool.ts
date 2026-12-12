// Daily Rival question pool: 80+ question templates built from one day's real
// CoinGecko snapshot (top 50 coins with every field, the Solana ecosystem,
// trending searches and the global market). Each template belongs to the world
// that teaches its idea, so a player only meets questions they've reached.
// Every question shows the real data it's about (table, bars, line or donut).
// If today's numbers don't give a clear, fair answer, the template is skipped.
import { preferFeatured } from "./featured.ts";
import type { BarPickStep, ChoiceStep, DataSource, FillStep, MatchStep, OrderStep, QuestionStep, Visual } from "../lesson/types.ts";
import { fmtPct, fmtPrice } from "./candles.ts";
import { seeded } from "./rival.ts";

export type PoolCoin = {
  id: string; name: string; symbol: string;
  price: number; mcap: number; vol: number; rank: number | null;
  circ: number | null; max: number | null;
  high24: number | null; low24: number | null;
  ath: number | null; athPct: number | null; athDate: string | null; atl: number | null;
  spark: number[];
  h1: number | null; h24: number | null; d7: number | null; d30: number | null; y1: number | null;
};
export type RivalMarket = {
  coins: PoolCoin[]; // top 50 by market cap
  solana: PoolCoin[]; // Solana ecosystem, by market cap
  trending: { id: string; name: string; symbol: string; rank: number | null }[];
  global: { totalMarketCapUsd: number; btcDominance: number; ethDominance: number | null; change24h: number | null } | null;
  fetchedAt: string;
};
export type PoolQ = { tpl: string; world: number; step: QuestionStep };

type Ctx = { m: RivalMarket; rnd: () => number; coins: PoolCoin[]; stables: PoolCoin[]; src: (cs: { id: string; name: string }[], endpoint?: string) => DataSource };
type Tpl = { id: string; world: number; build: (c: Ctx) => QuestionStep | null };

// ---------- helpers ----------
const STABLE_IDS = new Set(["tether", "usd-coin", "dai", "ethena-usde", "first-digital-usd", "usds", "paypal-usd", "usd1-wlfi", "true-usd", "frax", "binance-usd", "ripple-usd", "falcon-usd", "global-dollar", "bfusd"]);
export const isStable = (c: { id: string; symbol: string; price: number }) => STABLE_IDS.has(c.id) || (/usd/i.test(c.symbol) && c.price > 0.95 && c.price < 1.05);
/** Copies and asset-backed tokens (wrapped/staked BTC and ETH, gold, tokenised funds) make confusing quiz coins. */
export const isCopy = (c: { id: string; name: string; symbol: string }) =>
  /wrapped|staked|bridged|restaked|liquid staking|\bgold\b|fund|treasur|institutional/i.test(c.name) || /^(w|cb|st|wst|re|we|r|m)?(btc|eth|steth|eeth)$/i.test(c.symbol) && !["bitcoin", "ethereum"].includes(c.id) || ["pax-gold", "tether-gold", "blackrock-usd-institutional-digital-liquidity-fund"].includes(c.id);

const nn = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);
function sample<T>(rnd: () => number, xs: T[], n: number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, n);
}
const pickOne = <T,>(rnd: () => number, xs: T[]) => xs[Math.floor(rnd() * xs.length)];
/** One coin for a single-coin question: the owner's featured coins first (2026-12-12), else any. */
const pickCoin = <T extends { id: string }>(rnd: () => number, xs: T[]) => pickOne(rnd, preferFeatured(xs));
const money = (v: number) => (v >= 1e12 ? `$${(v / 1e12).toFixed(2)} trillion` : v >= 1e9 ? `$${(v / 1e9).toFixed(1)} billion` : v >= 1e6 ? `$${(v / 1e6).toFixed(0)} million` : `$${fmtPrice(v)}`);
const usd = (v: number) => `$${fmtPrice(v)}`;
const count = (v: number) => (v >= 1e12 ? `${(v / 1e12).toFixed(1)} trillion` : v >= 1e9 ? `${(v / 1e9).toFixed(1)} billion` : v >= 1e6 ? `${(v / 1e6).toFixed(1)} million` : Math.round(v).toLocaleString("en-US"));
const pct1 = (v: number) => `${v.toFixed(1)}%`;
const year = (d: string | null) => (d ? Number(d.slice(0, 4)) : NaN);
const rel = (vs: number[]) => { const m = Math.max(...vs.map(Math.abs)); return (v: number) => (m > 0 ? Math.abs(v) / m : 0); };
const shuffleChoices = (rnd: () => number, cs: { id: string; label: string }[]) => sample(rnd, cs, cs.length);
const say = (rnd: () => number, prompts: string[], vars: Record<string, string> = {}) => pickOne(rnd, prompts).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
/** 7-day sparkline down-sampled to about 28 points (every 6 hours). */
function sparkPoints(c: PoolCoin, asPct = false) {
  const s = c.spark;
  const pts = s.filter((_, i) => i % 6 === 0 || i === s.length - 1);
  return pts.map((v, i) => ({ label: i === 0 ? "7 days ago" : i === pts.length - 1 ? "Now" : "", value: asPct ? ((v - s[0]) / s[0]) * 100 : v }));
}
const hasSpark = (c: PoolCoin) => c.spark.length >= 100;
const lineOf = (c: PoolCoin, asPct = false, note?: string): Visual => ({ type: "line", points: sparkPoints(c, asPct), unit: asPct ? "%" : "$", note: note ?? "CoinGecko 7-day sparkline (hourly prices)." });
/** Distractors that are clearly different from the answer (at least 25% away and from each other). */
function numChoices(rnd: () => number, answer: number, tries: number[], fmt: (v: number) => string) {
  const picked: number[] = [answer];
  for (const t of tries) if (picked.length < 4 && t > 0 && picked.every((p) => Math.abs(t - p) / Math.max(p, t) >= 0.25)) picked.push(t);
  if (picked.length < 3) return null;
  const labels = picked.map(fmt);
  if (new Set(labels).size !== labels.length) return null;
  return { choices: shuffleChoices(rnd, picked.map((v, i) => ({ id: `n${i}`, label: fmt(v) }))), answer: "n0" };
}
/** A value that must sit clearly inside one bucket (not within `margin` of an edge). */
function bucket(v: number, edges: number[], margin: number) {
  if (edges.some((e) => Math.abs(v - e) < margin)) return -1;
  return edges.filter((e) => v >= e).length;
}

// ---------- generic makers ----------
type MetricOpt = {
  metric: (c: PoolCoin) => number | null;
  hi: boolean; // pick the highest (true) or lowest (false)
  abs?: boolean; // compare by size, up or down
  prompts: string[];
  show: (v: number) => string;
  minGap: number; // the winner must beat second place by this much (metric units)
  why: (c: PoolCoin, v: number) => string;
  from?: (c: Ctx) => PoolCoin[];
  n?: number;
  as?: "bars" | "table";
  col?: string;
  endpoint?: string;
};
function metricPick(id: string, world: number, o: MetricOpt): Tpl {
  return {
    id, world,
    build: (c) => {
      const pool = (o.from ? o.from(c) : c.coins).filter((x) => nn(o.metric(x)));
      if (pool.length < (o.n ?? 4)) return null;
      for (let t = 0; t < 8; t++) {
        const set = sample(c.rnd, pool, o.n ?? 4);
        const key = (x: PoolCoin) => { const v = o.metric(x)!; return o.abs ? Math.abs(v) : v; };
        const by = [...set].sort((a, b) => (o.hi ? key(b) - key(a) : key(a) - key(b)));
        if (Math.abs(key(by[0]) - key(by[1])) < o.minGap) continue;
        const v = o.metric(by[0])!;
        const prompt = say(c.rnd, o.prompts);
        const explain = o.why(by[0], v);
        const data = c.src(set, o.endpoint);
        if (o.as === "table") {
          // Size bars only when every value is positive; for +/- changes they'd mislead.
          const vals = set.map((x) => o.metric(x)!);
          const r = vals.every((v) => v >= 0) ? rel(vals) : () => undefined;
          return {
            kind: "choice", id: `rival-${id}`, phase: "conquer", prompt,
            choices: set.map((x) => ({ id: x.id, label: x.name })), answer: by[0].id, explain, data,
            table: { columns: ["Coin", o.col ?? "Value"], rows: set.map((x) => ({ cells: [x.name, o.show(o.metric(x)!)], bar: r(o.metric(x)!) })), note: "Real numbers from CoinGecko." },
          } satisfies ChoiceStep;
        }
        return {
          kind: "bar-pick", id: `rival-${id}`, phase: "conquer", prompt,
          bars: set.map((x) => ({ label: x.name, value: o.metric(x)!, display: o.show(o.metric(x)!) })),
          answer: set.indexOf(by[0]), explain, data,
        } satisfies BarPickStep;
      }
      return null;
    },
  };
}
function metricOrder(id: string, world: number, o: { metric: (c: PoolCoin) => number | null; prompt: string; col: string; show: (v: number) => string; ends: [string, string]; minRel: number; from?: (c: Ctx) => PoolCoin[]; why: string }): Tpl {
  return {
    id, world,
    build: (c) => {
      const pool = (o.from ? o.from(c) : c.coins).filter((x) => nn(o.metric(x)));
      for (let t = 0; t < 8 && pool.length >= 4; t++) {
        const set = sample(c.rnd, pool, 4);
        const by = [...set].sort((a, b) => o.metric(b)! - o.metric(a)!);
        const ok = by.every((x, i) => i === 0 || Math.abs(o.metric(by[i - 1])! - o.metric(x)!) >= Math.abs(o.metric(by[i - 1])!) * o.minRel);
        if (!ok) continue;
        return {
          kind: "order", id: `rival-${id}`, phase: "conquer", prompt: o.prompt,
          items: by.map((x) => x.name), ends: o.ends,
          explain: `${o.why} ${by.map((x) => `${x.name} (${o.show(o.metric(x)!)})`).join(", then ")}.`,
          table: { columns: ["Coin", o.col], rows: set.map((x) => ({ cells: [x.name, o.show(o.metric(x)!)] })), note: "Real numbers from CoinGecko." },
          data: c.src(set),
        } satisfies OrderStep;
      }
      return null;
    },
  };
}

// ---------- the templates ----------
const turnover = (x: PoolCoin) => (x.mcap > 0 ? (x.vol / x.mcap) * 100 : null);
const range24 = (x: PoolCoin) => (nn(x.high24) && nn(x.low24) && x.low24 > 0 ? ((x.high24 - x.low24) / x.low24) * 100 : null);
const circPct = (x: PoolCoin) => (nn(x.circ) && nn(x.max) && x.max > 0 ? (x.circ / x.max) * 100 : null);
const sinceAtl = (x: PoolCoin) => (nn(x.atl) && x.atl > 0 ? x.price / x.atl : null);
const swing7 = (x: PoolCoin) => (hasSpark(x) ? ((Math.max(...x.spark) - Math.min(...x.spark)) / Math.min(...x.spark)) * 100 : null);
const offPeak7 = (x: PoolCoin) => (hasSpark(x) ? ((x.spark[x.spark.length - 1] - Math.max(...x.spark)) / Math.max(...x.spark)) * 100 : null);
const solEco = (c: Ctx) => c.m.solana.filter((x) => !isStable(x));

export const TEMPLATES: Tpl[] = [
  // ===== World 1 · Crypto Basics: price, market cap, rank, supply, stablecoins =====
  metricPick("w1-price-high", 1, { metric: (x) => x.price, hi: true, prompts: ["Which of these costs the most for one coin?", "Tap the coin with the highest price per coin."], show: usd, minGap: 0.01, why: (x, v) => `${x.name} costs the most for one coin, at ${usd(v)}. But a high price alone doesn't make a coin big. Market cap, which is price times the number of coins, shows its real size.` }),
  metricPick("w1-price-low", 1, { metric: (x) => x.price, hi: false, prompts: ["Which of these is the cheapest per coin?", "Tap the lowest price per coin."], show: usd, minGap: 0.001, as: "table", col: "Price", why: (x, v) => `${x.name} is the cheapest here, at ${usd(v)} per coin. Cheap per coin is not the same as cheap overall, because some coins have billions of units out there.` }),
  metricPick("w1-mcap-high", 1, { metric: (x) => x.mcap, hi: true, prompts: ["Market cap = price × coins out there. Which is the biggest?", "Tap the biggest coin by market cap."], show: money, minGap: 1e8, why: (x, v) => `${x.name} is the biggest here, with a market cap of about ${money(v)}. That is the price of one coin multiplied by all the coins in circulation.` }),
  metricPick("w1-mcap-low", 1, { metric: (x) => x.mcap, hi: false, prompts: ["Which of these is the smallest by market cap?"], show: money, minGap: 5e7, as: "table", col: "Market cap", why: (x, v) => `${x.name} is the smallest here, at about ${money(v)}. Smaller coins usually need less money to move their price, so they tend to swing more.` }),
  metricOrder("w1-rank-order", 1, { metric: (x) => x.mcap, prompt: "Put these in order of market cap, biggest first.", col: "Market cap", show: money, ends: ["Biggest", "Smallest"], minRel: 0.05, why: "From biggest to smallest, here are the market caps:" }),
  {
    id: "w1-price-vs-size", world: 1,
    build: (c) => {
      for (let t = 0; t < 12; t++) {
        const [a, b] = sample(c.rnd, c.coins, 2);
        if (!a || !b || (a.price > b.price) === (a.mcap > b.mcap) || Math.abs(a.mcap - b.mcap) / Math.max(a.mcap, b.mcap) < 0.15) continue;
        const big = a.mcap > b.mcap ? a : b, pricey = a.price > b.price ? a : b;
        return {
          kind: "choice", id: "rival-w1-price-vs-size", phase: "conquer", prompt: `${pricey.name} has the higher price. Which one is actually bigger?`,
          choices: [{ id: a.id, label: a.name }, { id: b.id, label: b.name }], answer: big.id,
          explain: `${big.name} is bigger, with a market cap of ${money(big.mcap)}. The price of one coin doesn't tell you size. Price multiplied by the number of coins does.`,
          table: { columns: ["Coin", "Price", "Coins out", "Market cap"], rows: [a, b].map((x) => ({ cells: [x.name, usd(x.price), nn(x.circ) ? count(x.circ) : "–", money(x.mcap)] })) },
          data: c.src([a, b]),
        } satisfies ChoiceStep;
      }
      return null;
    },
  },
  {
    id: "w1-rank-of", world: 1,
    build: (c) => {
      const top = c.m.coins.filter((x) => nn(x.rank)).slice(0, 10);
      if (top.length < 8) return null;
      const x = pickCoin(c.rnd, top.slice(2));
      const r = x.rank!;
      const opts = [r, r - 2, r + 2, r + 4].filter((v) => v >= 1);
      return {
        kind: "choice", id: "rival-w1-rank-of", phase: "conquer", prompt: `Here are today's top coins, shuffled. Where does ${x.name} rank by market cap?`,
        choices: shuffleChoices(c.rnd, opts.slice(0, 4).map((v) => ({ id: String(v), label: `#${v}` }))), answer: String(r),
        explain: `${x.name} is number ${r}. Count the market caps from the biggest down, and its place in that list is its rank.`,
        table: { columns: ["Coin", "Market cap"], rows: sample(c.rnd, top, top.length).map((y) => ({ cells: [y.name, money(y.mcap)], bar: y.mcap / top[0].mcap })) },
        data: c.src(top),
      } satisfies ChoiceStep;
    },
  },
  metricPick("w1-supply-most", 1, { metric: (x) => x.circ, hi: true, prompts: ["Which of these has the most coins in circulation?"], show: count, minGap: 1, as: "table", col: "Coins out", why: (x, v) => `${x.name} has the most coins out, about ${count(v)}. When there are many coins, each one usually has a lower price.` }),
  metricPick("w1-supply-least", 1, { metric: (x) => x.circ, hi: false, prompts: ["Which of these has the fewest coins out there?"], show: count, minGap: 1, why: (x, v) => `${x.name} has the fewest coins out, only ${count(v)}. With fewer coins to share the value, each one can carry a higher price.` }),
  {
    id: "w1-capped", world: 1,
    build: (c) => {
      const capped = c.coins.filter((x) => nn(x.max)), open = c.coins.filter((x) => !nn(x.max));
      if (!capped.length || open.length < 3) return null;
      const one = pickOne(c.rnd, capped), rest = sample(c.rnd, open, 3), set = sample(c.rnd, [one, ...rest], 4);
      return {
        kind: "choice", id: "rival-w1-capped", phase: "conquer", prompt: "Only one of these has a hard limit on how many coins can ever exist. Which?",
        choices: set.map((x) => ({ id: x.id, label: x.name })), answer: one.id,
        explain: `${one.name} can never have more than ${count(one.max!)} coins. The others list no maximum on CoinGecko, so more of them can still be created.`,
        table: { columns: ["Coin", "Coins out", "Max supply"], rows: set.map((x) => ({ cells: [x.name, nn(x.circ) ? count(x.circ) : "–", nn(x.max) ? count(x.max) : "no limit"] })) },
        data: c.src(set),
      } satisfies ChoiceStep;
    },
  },
  {
    id: "w1-uncapped", world: 1,
    build: (c) => {
      const capped = c.coins.filter((x) => nn(x.max)), open = c.coins.filter((x) => !nn(x.max));
      if (capped.length < 3 || !open.length) return null;
      const one = pickOne(c.rnd, open), set = sample(c.rnd, [one, ...sample(c.rnd, capped, 3)], 4);
      return {
        kind: "choice", id: "rival-w1-uncapped", phase: "conquer", prompt: "Which of these has no maximum supply?",
        choices: set.map((x) => ({ id: x.id, label: x.name })), answer: one.id,
        explain: `${one.name} has no maximum supply listed on CoinGecko. That means new coins can keep being made, while the others have a hard limit.`,
        table: { columns: ["Coin", "Max supply"], rows: set.map((x) => ({ cells: [x.name, nn(x.max) ? count(x.max) : "no limit"] })) },
        data: c.src(set),
      } satisfies ChoiceStep;
    },
  },
  {
    id: "w1-peg-check", world: 1,
    build: (c) => {
      if (!c.stables.length) return null;
      const s = pickOne(c.rnd, c.stables), cents = Math.abs(s.price - 1) * 100;
      if (cents > 0.3 && cents < 1) return null;
      return {
        kind: "choice", id: "rival-w1-peg-check", phase: "conquer", prompt: `${s.name} is a stablecoin. Is it holding its $1 peg right now?`,
        choices: [{ id: "yes", label: "Yes: within a cent of $1" }, { id: "no", label: "No: a cent or more away" }], answer: cents <= 0.3 ? "yes" : "no",
        explain: `${s.name} is at $${s.price.toFixed(4)}, which is ${cents.toFixed(2)} cents from $1. A stablecoin holds its peg when it stays within about a cent of $1.`,
        table: { columns: ["Stablecoin", "Price", "24h"], rows: c.stables.slice(0, 5).map((x) => ({ cells: [x.name, `$${x.price.toFixed(4)}`, nn(x.h24) ? fmtPct(x.h24) : "–"] })) },
        data: c.src(c.stables.slice(0, 5)),
      } satisfies ChoiceStep;
    },
  },
  metricPick("w1-peg-furthest", 1, { from: (c) => c.stables, metric: (x) => Math.abs(x.price - 1) * 100, hi: true, n: 3, prompts: ["Stablecoins aim for $1. Which is furthest from it right now?"], show: (v) => `${v.toFixed(2)}¢ off`, minGap: 0.05, why: (x) => `${x.name} is at $${x.price.toFixed(4)}, the furthest from $1 of these. Stablecoins are built to hold $1, so even a small gap is worth noticing.` }),
  {
    id: "w1-btc-share", world: 1,
    build: (c) => {
      const g = c.m.global; if (!g) return null;
      const d = g.btcDominance, eth = g.ethDominance ?? 0;
      const b = bucket(d, [40, 50, 60, 70], 1.5); if (b < 0) return null;
      const labels = ["Under 40%", "40% to 50%", "50% to 60%", "60% to 70%", "Over 70%"];
      return {
        kind: "choice", id: "rival-w1-btc-share", phase: "conquer", prompt: "Read the donut: how much of the whole crypto market is Bitcoin?",
        choices: labels.map((l, i) => ({ id: String(i), label: l })).slice(Math.max(0, b - 2), Math.max(0, b - 2) + 4), answer: String(b),
        explain: `Bitcoin makes up ${pct1(d)} of the whole crypto market by market cap. This share is called Bitcoin dominance, and it shows how much of crypto is Bitcoin.`,
        visual: { type: "donut", slices: [{ label: "Bitcoin", value: d, display: pct1(d) }, ...(eth ? [{ label: "Ethereum", value: eth, display: pct1(eth) }] : []), { label: "Everything else", value: 100 - d - eth, display: pct1(100 - d - eth) }], note: "CoinGecko /global, share of total market cap." },
        data: { provider: "CoinGecko", endpoint: "/global", coin: "global", coinName: "Whole crypto market", fetchedAt: c.m.fetchedAt },
      } satisfies ChoiceStep;
    },
  },
  {
    id: "w1-total-market", world: 1,
    build: (c) => {
      const g = c.m.global; if (!g) return null;
      const t = g.totalMarketCapUsd / 1e12;
      const r = numChoices(c.rnd, t, [t * 0.5, t * 2, t * 3.5, t * 0.25], (v) => `About $${v.toFixed(1)} trillion`); if (!r) return null;
      const top = c.m.coins.slice(0, 5);
      return {
        kind: "choice", id: "rival-w1-total-market", phase: "conquer", prompt: "All crypto together: what is the total market cap today?", ...r,
        explain: `CoinGecko adds up every coin it tracks and gets about ${money(g.totalMarketCapUsd)}. Each coin's share in the table helps you check that total.`,
        table: { columns: ["Coin", "Market cap", "Share"], rows: top.map((x) => ({ cells: [x.name, money(x.mcap), pct1((x.mcap / g.totalMarketCapUsd) * 100)], bar: x.mcap / top[0].mcap })), note: "Use a coin's size and its share to work out the total." },
        data: { provider: "CoinGecko", endpoint: "/global", coin: "global", coinName: "Whole crypto market", fetchedAt: c.m.fetchedAt },
      } satisfies ChoiceStep;
    },
  },
  {
    id: "w1-stables-top20", world: 1,
    build: (c) => {
      const top = c.m.coins.slice(0, 20), n = top.filter(isStable).length;
      if (top.length < 20) return null;
      const opts = [n, n + 1, n + 2, Math.max(0, n - 1)].filter((v, i, a) => a.indexOf(v) === i);
      return {
        kind: "choice", id: "rival-w1-stables-top20", phase: "conquer", prompt: "Count the stablecoins (tokens built to stay at $1) in today's top 20.",
        choices: opts.sort((a, b) => a - b).map((v) => ({ id: String(v), label: String(v) })), answer: String(n),
        explain: `There are ${n}: ${top.filter(isStable).map((x) => x.name).join(", ")}. You can spot stablecoins because their price sits at about $1.`,
        table: { columns: ["#", "Coin", "Price"], rows: top.map((x) => ({ cells: [String(x.rank ?? ""), x.name, x.price < 2 ? `$${x.price.toFixed(4)}` : usd(x.price)] })) },
        data: c.src(top),
      } satisfies ChoiceStep;
    },
  },
  {
    id: "w1-mcap-math", world: 1,
    build: (c) => {
      const x = pickCoin(c.rnd, c.coins.filter((y) => nn(y.circ)));
      if (!x) return null;
      const v = x.price * x.circ!;
      const r = numChoices(c.rnd, v, [v * 10, v / 10, v * 3, v / 3], money); if (!r) return null;
      return {
        kind: "choice", id: "rival-w1-mcap-math", phase: "conquer", prompt: `${x.name}: price × coins out = market cap. Roughly how much is that?`, ...r,
        explain: `${usd(x.price)} × ${count(x.circ!)} coins comes to about ${money(v)}. That matches CoinGecko's market cap of ${money(x.mcap)}, so the formula works.`,
        table: { columns: ["", x.name], rows: [{ cells: ["Price", usd(x.price)] }, { cells: ["Coins out", count(x.circ!)] }] },
        data: c.src([x]),
      } satisfies ChoiceStep;
    },
  },
  metricPick("w1-circ-least", 1, { from: (c) => c.coins.filter((x) => nn(circPct(x))), metric: circPct, hi: false, prompts: ["Which of these has the smallest share of its max supply out so far?"], show: pct1, minGap: 5, as: "table", col: "Out of max", why: (x, v) => `Only ${pct1(v)} of ${x.name}'s ${count(x.max!)} maximum coins are out so far. More coins may still arrive, which can add selling pressure later.` }),
  {
    id: "w1-circ-share", world: 1,
    build: (c) => {
      const x = pickCoin(c.rnd, c.coins.filter((y) => nn(circPct(y))));
      if (!x) return null;
      const p = circPct(x)!, b = bucket(p, [25, 50, 75, 95], 3); if (b < 0) return null;
      const labels = ["Under 25%", "25% to 50%", "50% to 75%", "75% to 95%", "Over 95%"];
      return {
        kind: "choice", id: "rival-w1-circ-share", phase: "conquer", prompt: `How much of ${x.name}'s maximum supply is already out?`,
        choices: labels.map((l, i) => ({ id: String(i), label: l })), answer: String(b),
        explain: `${count(x.circ!)} of a possible ${count(x.max!)} coins are out, which is ${pct1(p)}. The rest can still be released over time.`,
        table: { columns: [x.name, "Coins"], rows: [{ cells: ["Out now", count(x.circ!)] }, { cells: ["Maximum ever", count(x.max!)] }] },
        data: c.src([x]),
      } satisfies ChoiceStep;
    },
  },
  {
    id: "w1-times-bigger", world: 1,
    build: (c) => {
      const btc = c.m.coins[0]; const x = pickCoin(c.rnd, c.coins.slice(3, 30));
      if (!btc || !x) return null;
      const k = btc.mcap / x.mcap;
      const r = numChoices(c.rnd, k, [k * 4, k / 4, k * 10], (v) => `About ${v >= 10 ? Math.round(v) : v.toFixed(1)}×`); if (!r) return null;
      return {
        kind: "choice", id: "rival-w1-times-bigger", phase: "conquer", prompt: `${btc.name} is how many times bigger than ${x.name} by market cap?`, ...r,
        explain: `${money(btc.mcap)} divided by ${money(x.mcap)} is about ${k.toFixed(1)}. So ${btc.name} is roughly ${k.toFixed(1)} times bigger than ${x.name}.`,
        visual: { type: "bars", bars: [btc, x].map((y) => ({ label: y.name, value: y.mcap, display: money(y.mcap) })) },
        data: c.src([btc, x]),
      } satisfies ChoiceStep;
    },
  },

  // ===== World 2 · Wallets and Safety: hype, trending, all-time highs, tickers =====
  {
    id: "w2-trending-rank", world: 2,
    build: (c) => {
      const t = c.m.trending.filter((x) => nn(x.rank)).slice(0, 7);
      if (t.length < 4) return null;
      const by = [...t].sort((a, b) => a.rank! - b.rank!);
      if (by[1].rank! - by[0].rank! < 3) return null;
      const set = sample(c.rnd, t, Math.min(4, t.length)); if (!set.includes(by[0])) set[0] = by[0];
      return {
        kind: "choice", id: "rival-w2-trending-rank", phase: "conquer", prompt: "These are trending on CoinGecko right now. Which is the most established (best market cap rank)?",
        choices: shuffleChoices(c.rnd, set.map((x) => ({ id: x.id, label: x.name }))), answer: by[0].id,
        explain: `${by[0].name} has the best rank, number ${by[0].rank}. Remember that trending only means many people are searching for it. It doesn't mean the coin is safe or big.`,
        table: { columns: ["Trending coin", "Ticker", "Rank"], rows: set.map((x) => ({ cells: [x.name, x.symbol.toUpperCase(), `#${x.rank}`] })) },
        data: { provider: "CoinGecko", endpoint: "/search/trending", coin: set.map((x) => x.id).join(","), coinName: set.map((x) => x.name).join(", "), fetchedAt: c.m.fetchedAt },
      } satisfies ChoiceStep;
    },
  },
  {
    id: "w2-trending-small", world: 2,
    build: (c) => {
      const t = c.m.trending.slice(0, 10); if (t.length < 6) return null;
      const n = t.filter((x) => !nn(x.rank) || x.rank > 300).length;
      const opts = [n, n + 2, Math.max(0, n - 2), n + 4].filter((v, i, a) => a.indexOf(v) === i && v <= t.length);
      if (opts.length < 3) return null;
      return {
        kind: "choice", id: "rival-w2-trending-small", phase: "conquer", prompt: `Of the top ${t.length} trending coins, how many are tiny (ranked below #300 or unranked)?`,
        choices: opts.sort((a, b) => a - b).map((v) => ({ id: String(v), label: String(v) })), answer: String(n),
        explain: `${n} of the ${t.length} trending coins are tiny or unranked. Small, hyped coins can swing wildly, so check the data before you trust the buzz.`,
        table: { columns: ["Trending", "Rank"], rows: t.map((x) => ({ cells: [x.name, nn(x.rank) ? `#${x.rank}` : "unranked"] })) },
        data: { provider: "CoinGecko", endpoint: "/search/trending", coin: "trending", coinName: "Trending coins", fetchedAt: c.m.fetchedAt },
      } satisfies ChoiceStep;
    },
  },
  {
    id: "w2-trending-top50", world: 2,
    build: (c) => {
      const t = c.m.trending.slice(0, 10); if (t.length < 6) return null;
      const ids = new Set(c.m.coins.map((x) => x.id)); const n = t.filter((x) => ids.has(x.id)).length;
      const opts = [n, n + 1, n + 3, Math.max(0, n - 2)].filter((v, i, a) => a.indexOf(v) === i && v <= t.length);
      if (opts.length < 3) return null;
      return {
        kind: "choice", id: "rival-w2-trending-top50", phase: "conquer", prompt: "How many of today's trending coins are also in the top 50 by market cap?",
        choices: opts.sort((a, b) => a - b).map((v) => ({ id: String(v), label: String(v) })), answer: String(n),
        explain: `${n} of them are in the top 50. Read the rank column: any number above 50 means the coin is outside the top 50.`,
        table: { columns: ["Trending", "Rank"], rows: t.map((x) => ({ cells: [x.name, nn(x.rank) ? `#${x.rank}` : "unranked"] })) },
        data: { provider: "CoinGecko", endpoint: "/search/trending", coin: "trending", coinName: "Trending coins", fetchedAt: c.m.fetchedAt },
      } satisfies ChoiceStep;
    },
  },
  metricPick("w2-ath-far", 2, { metric: (x) => x.athPct, hi: false, prompts: ["Which of these is furthest below its all-time high?", "Tap the coin that has fallen most from its record price."], show: fmtPct, minGap: 3, why: (x, v) => `${x.name} is ${fmtPct(v)} below its record of ${usd(x.ath!)}. An old high is history, not a promise that the price will go back there.` }),
  metricPick("w2-ath-close", 2, { metric: (x) => x.athPct, hi: true, prompts: ["Which of these is closest to its all-time high?"], show: fmtPct, minGap: 2, as: "table", col: "From record high", why: (x, v) => `${x.name} is only ${fmtPct(v)} from its all-time high, the closest of these. It is trading near the best price it has ever had.` }),
  {
    id: "w2-ath-year", world: 2,
    build: (c) => {
      const x = pickCoin(c.rnd, c.coins.filter((y) => Number.isFinite(year(y.athDate)) && nn(y.ath)));
      if (!x) return null;
      const y = year(x.athDate);
      const opts = [y, y - 1, y - 3, y + 1].filter((v) => v >= 2013 && v <= new Date(c.m.fetchedAt).getUTCFullYear());
      if (opts.length < 3) return null;
      return {
        kind: "choice", id: "rival-w2-ath-year", phase: "conquer", prompt: `In which year did ${x.name} hit its all-time high?`,
        choices: shuffleChoices(c.rnd, opts.map((v) => ({ id: String(v), label: String(v) }))), answer: String(y),
        explain: `${x.name} reached its record of ${usd(x.ath!)} on ${x.athDate!.slice(0, 10)}. Today it is ${nn(x.athPct) ? fmtPct(x.athPct) : "some way"} from that high.`,
        table: { columns: [x.name, ""], rows: [{ cells: ["Price now", usd(x.price)] }, { cells: ["All-time high", usd(x.ath!)] }, { cells: ["From the high", nn(x.athPct) ? fmtPct(x.athPct) : "–"] }], note: "The date is the question." },
        data: c.src([x]),
      } satisfies ChoiceStep;
    },
  },
  {
    id: "w2-ath-climb", world: 2,
    build: (c) => {
      const x = pickCoin(c.rnd, c.coins.filter((y) => nn(y.athPct) && y.athPct! < -20 && y.athPct! > -97));
      if (!x) return null;
      const need = (1 / (1 + x.athPct! / 100) - 1) * 100;
      const r = numChoices(c.rnd, need, [-x.athPct!, need * 2, need / 2.5], (v) => `+${Math.round(v)}%`); if (!r) return null;
      return {
        kind: "choice", id: "rival-w2-ath-climb", phase: "conquer", prompt: `${x.name} is ${fmtPct(x.athPct!)} from its high. How much would it have to rise to get back?`, ...r,
        explain: `Going from ${usd(x.price)} back to ${usd(x.ath!)} takes a rise of about ${Math.round(need)}%. A loss always needs a bigger gain to recover, because the rise starts from a smaller number.`,
        visual: { type: "bars", bars: [{ label: "Now", value: x.price, display: usd(x.price) }, { label: "All-time high", value: x.ath!, display: usd(x.ath!) }] },
        data: c.src([x]),
      } satisfies ChoiceStep;
    },
  },
  metricPick("w2-since-atl", 2, { metric: sinceAtl, hi: true, prompts: ["Which of these has grown the most since its all-time low?"], show: (v) => `${v >= 100 ? Math.round(v).toLocaleString("en-US") : v.toFixed(1)}×`, minGap: 2, as: "table", col: "Times its lowest price", why: (x, v) => `${x.name} is now about ${Math.round(v)} times its lowest ever price of ${usd(x.atl!)}. Coins that rose a lot can also fall a lot.` }),
  {
    id: "w2-tickers", world: 2,
    build: (c) => {
      const set = sample(c.rnd, c.coins.filter((x) => x.symbol.toLowerCase() !== x.name.toLowerCase()), 4);
      if (set.length < 4 || new Set(set.map((x) => x.symbol.toUpperCase())).size < 4) return null;
      return {
        kind: "match", id: "rival-w2-tickers", phase: "conquer", prompt: "Scammers copy tickers. Match each real coin to its CoinGecko ticker.",
        pairs: set.map((x) => ({ left: x.name, right: x.symbol.toUpperCase() })),
        explain: "The real tickers are " + set.map((x) => `${x.name} = ${x.symbol.toUpperCase()}`).join(", ") + ". Scammers often copy a famous ticker, so always check the ticker and the contract address.",
        table: { columns: ["Coin", "Rank", "Price"], rows: set.map((x) => ({ cells: [x.name, `#${x.rank}`, usd(x.price)] })) },
        data: c.src(set),
      } satisfies MatchStep;
    },
  },
  metricPick("w2-1y-worst", 2, { metric: (x) => x.y1, hi: false, prompts: ["Hype fades. Which of these lost the most over the past year?"], show: fmtPct, minGap: 5, why: (x, v) => `${x.name} changed ${fmtPct(v)} over the past year, the worst of these. Hype can fade fast, and a popular coin can lose most of its value.` }),
  metricPick("w2-1y-best", 2, { metric: (x) => x.y1, hi: true, prompts: ["Which of these did best over the past year?"], show: fmtPct, minGap: 5, as: "table", col: "1 year", why: (x, v) => `${x.name} changed ${fmtPct(v)} in a year, the best of these. A great year tells you about the past, not about the next one.` }),
  {
    id: "w2-ath-price", world: 2,
    build: (c) => {
      const x = pickCoin(c.rnd, c.coins.filter((y) => nn(y.ath) && nn(y.athPct)));
      if (!x) return null;
      const r = numChoices(c.rnd, x.ath!, [x.ath! * 2.5, x.ath! / 2.5, x.ath! * 6], usd); if (!r) return null;
      return {
        kind: "choice", id: "rival-w2-ath-price", phase: "conquer", prompt: `${x.name} is ${fmtPct(x.athPct!)} from its all-time high. What was that high?`, ...r,
        explain: `Its record was ${usd(x.ath!)}. Today's price of ${usd(x.price)} is ${fmtPct(x.athPct!)} from that high.`,
        table: { columns: [x.name, ""], rows: [{ cells: ["Price now", usd(x.price)] }, { cells: ["From the high", fmtPct(x.athPct!)] }] },
        data: c.src([x]),
      } satisfies ChoiceStep;
    },
  },
  metricOrder("w2-ath-order", 2, { metric: (x) => x.athPct, prompt: "Order these from closest to furthest from their all-time high.", col: "From record high", show: fmtPct, ends: ["Closest", "Furthest"], minRel: 0.15, why: "From closest to furthest, here is how far each is from its all-time high:" }),

  // ===== World 3 · Market Fundamentals: volume, liquidity, 24h moves, buyers and sellers =====
  metricPick("w3-vol-high", 3, { metric: (x) => x.vol, hi: true, prompts: ["Volume = money traded. Which was traded the most in 24 hours?"], show: money, minGap: 1e7, why: (x, v) => `${x.name} had the most money traded, about ${money(v)} in 24 hours. High volume means many buyers and sellers, so it's usually easy to trade.` }),
  metricPick("w3-vol-low", 3, { metric: (x) => x.vol, hi: false, prompts: ["Which of these had the least money traded in 24 hours?"], show: money, minGap: 5e6, as: "table", col: "24h volume", why: (x, v) => `${x.name} had the least money traded, about ${money(v)} in 24 hours. Low volume can make a coin harder to buy or sell without moving its price.` }),
  metricPick("w3-turnover-high", 3, { metric: turnover, hi: true, prompts: ["Which is traded the most for its size (volume ÷ market cap)?"], show: pct1, minGap: 1, why: (x, v) => `${pct1(v)} of ${x.name}'s whole market cap changed hands in one day, the most for its size. It's a very busy coin compared with how big it is.` }),
  metricPick("w3-turnover-low", 3, { metric: turnover, hi: false, prompts: ["Which is traded the least for its size?"], show: pct1, minGap: 0.5, as: "table", col: "Volume ÷ market cap", why: (x, v) => `Only ${pct1(v)} of ${x.name}'s market cap traded today, the least for its size. Fewer trades compared with its size means a quieter market.` }),
  metricPick("w3-24h-best", 3, { metric: (x) => x.h24, hi: true, prompts: ["Which of these is up the most in the last 24 hours?"], show: fmtPct, minGap: 0.4, why: (x, v) => `${x.name} rose ${fmtPct(v)} in 24 hours, the most of these. When a price goes up, buyers were pushing harder than sellers.` }),
  metricPick("w3-24h-worst", 3, { metric: (x) => x.h24, hi: false, prompts: ["Which of these dropped the most in 24 hours?"], show: fmtPct, minGap: 0.4, as: "table", col: "24h", why: (x, v) => `${x.name} changed ${fmtPct(v)} in 24 hours, the biggest drop here. When a price falls, sellers were pushing harder than buyers.` }),
  metricPick("w3-1h-move", 3, { metric: (x) => x.h1, hi: true, abs: true, prompts: ["Which moved the most in the last hour, up or down?"], show: fmtPct, minGap: 0.15, why: (x, v) => `${x.name} moved ${fmtPct(v)} in just one hour, the biggest move of these. We compare the size of the move, whether it went up or down.` }),
  metricPick("w3-range-wide", 3, { metric: range24, hi: true, prompts: ["Which swung the most between its 24h high and low?"], show: pct1, minGap: 0.5, why: (x) => `${x.name} went from ${usd(x.low24!)} to ${usd(x.high24!)} today, the widest range here. A wide range means a jumpy, volatile day.` }),
  metricPick("w3-range-narrow", 3, { metric: range24, hi: false, prompts: ["Which had the calmest day (smallest high-to-low range)?"], show: pct1, minGap: 0.4, as: "table", col: "24h range", why: (x) => `${x.name} only moved between ${usd(x.low24!)} and ${usd(x.high24!)} today. That narrow range makes it the calmest coin of these.` }),
  {
    id: "w3-up-count", world: 3,
    build: (c) => {
      const set = sample(c.rnd, c.coins.filter((x) => nn(x.h24) && Math.abs(x.h24) >= 0.1), 10);
      if (set.length < 8) return null;
      const n = set.filter((x) => x.h24! > 0).length;
      const opts = [n, n + 1, n - 1, n + 2].filter((v) => v >= 0 && v <= set.length);
      return {
        kind: "choice", id: "rival-w3-up-count", phase: "conquer", prompt: `How many of these ${set.length} coins are up over 24 hours?`,
        choices: [...new Set(opts)].sort((a, b) => a - b).map((v) => ({ id: String(v), label: String(v) })), answer: String(n),
        explain: `${n} coins are up and ${set.length - n} are down. A plus sign means the price is higher than it was 24 hours ago.`,
        table: { columns: ["Coin", "24h"], rows: set.map((x) => ({ cells: [x.name, fmtPct(x.h24!)] })) },
        data: c.src(set),
      } satisfies ChoiceStep;
    },
  },
  {
    id: "w3-push", world: 3,
    build: (c) => {
      const x = pickOne(c.rnd, c.coins.filter((y) => nn(y.h24) && Math.abs(y.h24) >= 0.5 && hasSpark(y)));
      if (!x) return null;
      const up = x.h24! > 0;
      return {
        kind: "fill", id: "rival-w3-push", phase: "conquer", prompt: `${x.name}, last 24 hours.`, text: "The price went ___, so ___ pushed harder.",
        options: ["up", "down", "buyers", "sellers"], answer: up ? ["up", "buyers"] : ["down", "sellers"],
        explain: `${x.name} changed ${fmtPct(x.h24!)} in 24 hours. ${x.h24! > 0 ? "The price went up, so buyers pushed harder than sellers." : "The price went down, so sellers pushed harder than buyers."}`,
        table: { columns: [x.name, ""], rows: [{ cells: ["Price now", usd(x.price)] }, { cells: ["24h high", nn(x.high24) ? usd(x.high24) : "–"] }, { cells: ["24h low", nn(x.low24) ? usd(x.low24) : "–"] }, { cells: ["24h change", fmtPct(x.h24!)] }] },
        data: c.src([x]),
      } satisfies FillStep;
    },
  },
  {
    id: "w3-vol-vs-price", world: 3,
    build: (c) => {
      for (let t = 0; t < 12; t++) {
        const [a, b] = sample(c.rnd, c.coins, 2);
        if (!a || !b || (a.price > b.price) === (a.vol > b.vol) || Math.abs(a.vol - b.vol) / Math.max(a.vol, b.vol) < 0.2) continue;
        const more = a.vol > b.vol ? a : b;
        return {
          kind: "choice", id: "rival-w3-vol-vs-price", phase: "conquer", prompt: "Which of these had more money traded today?",
          choices: [{ id: a.id, label: a.name }, { id: b.id, label: b.name }], answer: more.id,
          explain: `${more.name} had ${money(more.vol)} traded, the more of the two. A higher price per coin doesn't mean more money is being traded.`,
          table: { columns: ["Coin", "Price", "24h volume"], rows: [a, b].map((x) => ({ cells: [x.name, usd(x.price), money(x.vol)] })) },
          data: c.src([a, b]),
        } satisfies ChoiceStep;
      }
      return null;
    },
  },
  {
    id: "w3-in-range", world: 3,
    build: (c) => {
      for (let t = 0; t < 10; t++) {
        const x = pickOne(c.rnd, c.coins.filter((y) => nn(y.high24) && nn(y.low24) && y.high24! > y.low24!));
        if (!x) return null;
        const p = (x.price - x.low24!) / (x.high24! - x.low24!);
        const b = bucket(p, [1 / 3, 2 / 3], 0.08); if (b < 0 || p < 0 || p > 1) continue;
        const ids = ["low", "mid", "high"];
        return {
          kind: "choice", id: "rival-w3-in-range", phase: "conquer", prompt: `Where is ${x.name}'s price now inside today's range?`,
          choices: [{ id: "low", label: "Near the 24h low" }, { id: "mid", label: "In the middle" }, { id: "high", label: "Near the 24h high" }], answer: ids[b],
          explain: `The price of ${usd(x.price)} sits ${Math.round(p * 100)}% of the way from today's low of ${usd(x.low24!)} to the high of ${usd(x.high24!)}. That tells you where it stands within the day.`,
          table: { columns: [x.name, ""], rows: [{ cells: ["24h high", usd(x.high24!)] }, { cells: ["Price now", usd(x.price)] }, { cells: ["24h low", usd(x.low24!)] }] },
          data: c.src([x]),
        } satisfies ChoiceStep;
      }
      return null;
    },
  },
  {
    id: "w3-vol-share", world: 3,
    build: (c) => {
      const set = sample(c.rnd, c.coins, 4); if (set.length < 4) return null;
      const tot = set.reduce((a, x) => a + x.vol, 0), x = set[0], s = (x.vol / tot) * 100;
      const b = bucket(s, [10, 25, 50, 75], 3); if (b < 0) return null;
      const labels = ["Under 10%", "10% to 25%", "25% to 50%", "50% to 75%", "Over 75%"];
      return {
        kind: "choice", id: "rival-w3-vol-share", phase: "conquer", prompt: `Of all the money traded in these four, what share was ${x.name}?`,
        choices: labels.map((l, i) => ({ id: String(i), label: l })), answer: String(b),
        explain: `${x.name} had ${money(x.vol)} traded out of ${money(tot)} for all four, which is ${pct1(s)}. Comparing shares shows which coin is busiest.`,
        visual: { type: "bars", bars: set.map((y) => ({ label: y.name, value: y.vol, display: money(y.vol) })), note: "24h volume, CoinGecko." },
        data: c.src(set),
      } satisfies ChoiceStep;
    },
  },
  {
    id: "w3-day-vs-week", world: 3,
    build: (c) => {
      const x = pickOne(c.rnd, c.coins.filter((y) => nn(y.h24) && nn(y.d7) && Math.abs(y.h24) >= 0.3 && Math.abs(y.d7) >= 1 && y.h24 > 0 !== y.d7 > 0));
      if (!x) return null;
      return {
        kind: "fill", id: "rival-w3-day-vs-week", phase: "conquer", prompt: `${x.name}: read both numbers.`, text: "Today it's ___, but over the week it's ___.",
        options: ["up", "down"], answer: [x.h24! > 0 ? "up" : "down", x.d7! > 0 ? "up" : "down"],
        explain: `It changed ${fmtPct(x.h24!)} over 24 hours but ${fmtPct(x.d7!)} over 7 days. One day doesn't tell the whole story, so always check more than one timeframe.`,
        table: { columns: [x.name, "Change"], rows: [{ cells: ["1 hour", nn(x.h1) ? fmtPct(x.h1) : "–"] }, { cells: ["24 hours", fmtPct(x.h24!)] }, { cells: ["7 days", fmtPct(x.d7!)] }] },
        data: c.src([x]),
      } satisfies FillStep;
    },
  },
  {
    id: "w3-global-day", world: 3,
    build: (c) => {
      const g = c.m.global; if (!g || !nn(g.change24h) || Math.abs(g.change24h) < 0.3) return null;
      const top = c.m.coins.slice(0, 6).filter((x) => nn(x.h24));
      return {
        kind: "choice", id: "rival-w3-global-day", phase: "conquer", prompt: "Was the whole crypto market up or down over 24 hours?",
        choices: [{ id: "up", label: "Up" }, { id: "down", label: "Down" }], answer: g.change24h > 0 ? "up" : "down",
        explain: `The total market cap changed ${fmtPct(g.change24h)} in 24 hours, to ${money(g.totalMarketCapUsd)}. That number sums up the whole crypto market, not just one coin.`,
        table: { columns: ["", "24h"], rows: [{ cells: ["Whole market", fmtPct(g.change24h)] }, ...top.map((x) => ({ cells: [x.name, fmtPct(x.h24!)] }))] },
        data: { provider: "CoinGecko", endpoint: "/global", coin: "global", coinName: "Whole crypto market", fetchedAt: c.m.fetchedAt },
      } satisfies ChoiceStep;
    },
  },
  metricOrder("w3-vol-order", 3, { metric: (x) => x.vol, prompt: "Order these by 24h volume, most traded first.", col: "24h volume", show: money, ends: ["Most traded", "Least traded"], minRel: 0.1, why: "From most to least traded, here is the 24-hour volume:" }),

  // ===== World 4 · Reading Charts: lines, trends, highs and lows =====
  {
    id: "w4-line-trend", world: 4,
    build: (c) => {
      const x = pickOne(c.rnd, c.coins.filter((y) => hasSpark(y)));
      if (!x) return null;
      const s = x.spark, ch = ((s[s.length - 1] - s[0]) / s[0]) * 100;
      const tr = ch >= 5 ? "up" : ch <= -5 ? "down" : Math.abs(ch) <= 2 ? "sideways" : null; if (!tr) return null;
      return {
        kind: "choice", id: "rival-w4-line-trend", phase: "conquer", prompt: "A real top-50 coin's last 7 days, name hidden. What's the trend?",
        choices: [{ id: "up", label: "Uptrend: 5% or more higher" }, { id: "down", label: "Downtrend: 5% or more lower" }, { id: "sideways", label: "Sideways: within 2%" }], answer: tr,
        explain: `The coin was ${x.name}, and it changed ${fmtPct(ch)} over 7 days. Our rule: 5% or more is a trend, and within 2% is sideways.`, visual: lineOf(x, true, "Change from 7 days ago, CoinGecko hourly prices."), data: c.src([x]),
      } satisfies ChoiceStep;
    },
  },
  ...(["high", "low"] as const).map((k): Tpl => ({
    id: `w4-line-when-${k}`, world: 4,
    build: (c) => {
      for (let t = 0; t < 10; t++) {
        const x = pickOne(c.rnd, c.coins.filter((y) => hasSpark(y)));
        if (!x) return null;
        const s = x.spark, v = k === "high" ? Math.max(...s) : Math.min(...s), i = s.indexOf(v), n = s.length;
        const b = bucket(i, [n / 3, (2 * n) / 3], 8); if (b < 0) continue;
        return {
          kind: "choice", id: `rival-w4-line-when-${k}`, phase: "conquer", prompt: `${x.name}, last 7 days. When was the ${k === "high" ? "highest" : "lowest"} price?`,
          choices: [{ id: "0", label: "Early in the week" }, { id: "1", label: "Mid-week" }, { id: "2", label: "In the last few days" }], answer: String(b),
          explain: `The ${k === "high" ? "highest" : "lowest"} price was ${usd(v)}, about ${Math.round((n - 1 - i) / 24)} days ago. Find the ${k === "high" ? "top" : "bottom"} point of the line, then read where it sits from left to right.`, visual: lineOf(x), data: c.src([x]),
        } satisfies ChoiceStep;
      }
      return null;
    },
  })),
  {
    id: "w4-line-which", world: 4,
    build: (c) => {
      for (let t = 0; t < 10; t++) {
        const set = sample(c.rnd, c.coins.filter((y) => hasSpark(y) && nn(y.d7)), 3);
        if (set.length < 3) return null;
        const ds = set.map((x) => x.d7!).sort((a, b) => a - b);
        if (ds[1] - ds[0] < 3 || ds[2] - ds[1] < 3) continue;
        const x = set[0];
        return {
          kind: "choice", id: "rival-w4-line-which", phase: "conquer", prompt: "This line is one of these three coins. Match it using the 7-day change.",
          choices: shuffleChoices(c.rnd, set.map((y) => ({ id: y.id, label: `${y.name} (${fmtPct(y.d7!)})` }))), answer: x.id,
          explain: `The line ends ${fmtPct(((x.spark[x.spark.length - 1] - x.spark[0]) / x.spark[0]) * 100)} from where it started. That matches the 7-day change of ${x.name}.`,
          visual: lineOf(x, true, "Change from 7 days ago, name hidden."), data: c.src(set),
        } satisfies ChoiceStep;
      }
      return null;
    },
  },
  {
    id: "w4-line-swing", world: 4,
    build: (c) => {
      const x = pickOne(c.rnd, c.coins.filter((y) => hasSpark(y)));
      if (!x) return null;
      const sw = swing7(x)!;
      const r = numChoices(c.rnd, sw, [sw * 2.5, sw / 2.5, sw * 5], (v) => `About ${v.toFixed(v < 10 ? 1 : 0)}%`); if (!r) return null;
      return {
        kind: "choice", id: "rival-w4-line-swing", phase: "conquer", prompt: `${x.name}: from its 7-day low to its 7-day high, how far did it climb?`, ...r,
        explain: `From its weekly low of ${usd(Math.min(...x.spark))} to its high of ${usd(Math.max(...x.spark))}, it climbed about ${pct1(sw)}. That gap shows how much the price swung.`, visual: lineOf(x), data: c.src([x]),
      } satisfies ChoiceStep;
    },
  },
  {
    id: "w4-line-vs-start", world: 4,
    build: (c) => {
      const x = pickOne(c.rnd, c.coins.filter((y) => hasSpark(y)));
      if (!x) return null;
      const s = x.spark, ch = ((s[s.length - 1] - s[0]) / s[0]) * 100; if (Math.abs(ch) < 1) return null;
      return {
        kind: "choice", id: "rival-w4-line-vs-start", phase: "conquer", prompt: `Is ${x.name} higher or lower now than 7 days ago?`,
        choices: [{ id: "higher", label: "Higher" }, { id: "lower", label: "Lower" }], answer: ch > 0 ? "higher" : "lower",
        explain: `It went from ${usd(s[0])} to ${usd(s[s.length - 1])}, a change of ${fmtPct(ch)}. Compare the first point with the last one, and ignore the wiggles in between.`, visual: lineOf(x), data: c.src([x]),
      } satisfies ChoiceStep;
    },
  },
  metricPick("w4-7d-best", 4, { metric: (x) => x.d7, hi: true, prompts: ["Which of these had the best week?"], show: fmtPct, minGap: 1, why: (x, v) => `${x.name} changed ${fmtPct(v)} over 7 days, the best week of these. One good week doesn't make a trend on its own.` }),
  metricPick("w4-7d-worst", 4, { metric: (x) => x.d7, hi: false, prompts: ["Which of these had the worst week?"], show: fmtPct, minGap: 1, as: "table", col: "7 days", why: (x, v) => `${x.name} changed ${fmtPct(v)} over 7 days, the worst week here. Looking at a whole week smooths out the noise of single days.` }),
  metricPick("w4-30d-best", 4, { metric: (x) => x.d30, hi: true, prompts: ["Which of these is up the most over 30 days?"], show: fmtPct, minGap: 2, why: (x, v) => `${x.name} changed ${fmtPct(v)} over 30 days, the strongest of these. A month shows the bigger direction better than a single day.` }),
  metricPick("w4-30d-worst", 4, { metric: (x) => x.d30, hi: false, prompts: ["Which of these is down the most over 30 days?"], show: fmtPct, minGap: 2, as: "table", col: "30 days", why: (x, v) => `${x.name} changed ${fmtPct(v)} over 30 days, the weakest month of these. Zooming out to a month shows where the price has really been heading.` }),
  {
    id: "w4-timeframes", world: 4,
    build: (c) => {
      const x = pickOne(c.rnd, c.coins.filter((y) => [y.h1, y.h24, y.d7, y.d30].every(nn)));
      if (!x) return null;
      const tf = [["1 hour", x.h1!], ["24 hours", x.h24!], ["7 days", x.d7!], ["30 days", x.d30!]] as const;
      const by = [...tf].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); if (Math.abs(by[0][1]) - Math.abs(by[1][1]) < 1) return null;
      return {
        kind: "bar-pick", id: "rival-w4-timeframes", phase: "conquer", prompt: `${x.name} over four timeframes. Tap the biggest move, up or down.`,
        bars: tf.map(([l, v]) => ({ label: l, value: v, display: fmtPct(v) })), answer: tf.findIndex((t) => t[0] === by[0][0]),
        explain: `The ${by[0][0]} move of ${fmtPct(by[0][1])} is the biggest. The same coin can look calm or wild depending on how far you zoom out.`, data: c.src([x]),
      } satisfies BarPickStep;
    },
  },

  // ===== World 5 · Risk and Strategy: volatility, drawdowns, spreading risk =====
  metricPick("w5-swing-most", 5, { metric: swing7, hi: true, prompts: ["Which was the most volatile this week (7-day low to high)?"], show: pct1, minGap: 2, why: (x, v) => `${x.name} swung ${pct1(v)} between its lowest and highest price this week. Bigger swings mean bigger risk, in both directions.` }),
  metricPick("w5-swing-least", 5, { metric: swing7, hi: false, prompts: ["Which was the calmest this week?"], show: pct1, minGap: 1, as: "table", col: "7-day swing", why: (x, v) => `${x.name} only moved ${pct1(v)} from its weekly low to its weekly high. That makes it the calmest of these coins this week.` }),
  metricPick("w5-off-peak", 5, { metric: offPeak7, hi: false, prompts: ["Which is furthest below its highest price of the week?"], show: fmtPct, minGap: 1, why: (x, v) => `${x.name} is ${fmtPct(v)} below its highest price of the week. A fall from a recent peak like this is called a drawdown.` }),
  ...(["d30", "y1"] as const).map((k): Tpl => ({
    id: `w5-hindsight-${k}`, world: 5,
    build: (c) => {
      const x = pickOne(c.rnd, c.coins.filter((y) => nn(y[k]) && Math.abs(y[k]!) >= 3));
      if (!x) return null;
      const v = 1000 * (1 + x[k]! / 100), when = k === "d30" ? "30 days ago" : "a year ago";
      const r = numChoices(c.rnd, v, [v * 1.5, v / 1.5, 1000 + (1000 - v) || 500, v * 2.2], (n) => `About $${Math.round(n).toLocaleString("en-US")}`); if (!r) return null;
      return {
        kind: "choice", id: `rival-w5-hindsight-${k}`, phase: "conquer", prompt: `Hindsight maths (not advice): $1,000 of ${x.name} bought ${when} is worth about…`, ...r,
        explain: `A change of ${fmtPct(x[k]!)} turns $1,000 into about $${Math.round(v).toLocaleString("en-US")}. This is looking back only, and the past never promises the future.`,
        table: { columns: [x.name, "Change"], rows: [{ cells: ["7 days", nn(x.d7) ? fmtPct(x.d7) : "–"] }, { cells: ["30 days", nn(x.d30) ? fmtPct(x.d30) : "–"] }, { cells: ["1 year", nn(x.y1) ? fmtPct(x.y1) : "–"] }] },
        data: c.src([x]),
      } satisfies ChoiceStep;
    },
  })),
  {
    id: "w5-split", world: 5,
    build: (c) => {
      const set = sample(c.rnd, c.coins.filter((y) => nn(y.d7)), 2); if (set.length < 2) return null;
      const avg = (set[0].d7! + set[1].d7!) / 2, v = 100 * (1 + avg / 100);
      const opts = [v, 100 * (1 + set[0].d7! / 100), 100 * (1 + set[1].d7! / 100)].map((n) => Math.round(n * 100) / 100);
      if (new Set(opts.map((n) => n.toFixed(2))).size < 3 || Math.abs(set[0].d7! - set[1].d7!) < 2) return null;
      return {
        kind: "choice", id: "rival-w5-split", phase: "conquer", prompt: `$100 split evenly, $50 in each, a week ago. What is it worth now?`,
        choices: shuffleChoices(c.rnd, opts.map((n, i) => ({ id: `n${i}`, label: `$${n.toFixed(2)}` }))), answer: "n0",
        explain: `Half the money changed ${fmtPct(set[0].d7!)} and the other half changed ${fmtPct(set[1].d7!)}. Together that averages ${fmtPct(avg)}, which shows how splitting your money evens out the swings.`,
        table: { columns: ["Coin", "7 days"], rows: set.map((x) => ({ cells: [x.name, fmtPct(x.d7!)] })) },
        data: c.src(set),
      } satisfies ChoiceStep;
    },
  },
  {
    id: "w5-recover-30d", world: 5,
    build: (c) => {
      const x = pickOne(c.rnd, c.coins.filter((y) => nn(y.d30) && y.d30 <= -8));
      if (!x) return null;
      const need = (1 / (1 + x.d30! / 100) - 1) * 100;
      const r = numChoices(c.rnd, need, [-x.d30! * 0.5, need * 2, need * 3], (v) => `+${v.toFixed(0)}%`); if (!r) return null;
      return {
        kind: "choice", id: "rival-w5-recover-30d", phase: "conquer", prompt: `${x.name} fell ${fmtPct(x.d30!)} in 30 days. What gain gets it back to where it was?`, ...r,
        explain: `It would need to rise about ${need.toFixed(1)}% to get back. A fall always needs a bigger rise to recover, because the rise starts from a smaller number.`,
        visual: { type: "bars", bars: [{ label: "30 days ago", value: x.price / (1 + x.d30! / 100), display: usd(x.price / (1 + x.d30! / 100)) }, { label: "Now", value: x.price, display: usd(x.price) }], note: "30 days ago is worked out from CoinGecko's 30-day change." },
        data: c.src([x]),
      } satisfies ChoiceStep;
    },
  },
  {
    id: "w5-stable-vs-coin", world: 5,
    build: (c) => {
      const s = c.stables.find((y) => nn(y.d7)), x = pickOne(c.rnd, c.coins.filter((y) => nn(y.d7) && Math.abs(y.d7) >= 3));
      if (!s || !x) return null;
      const steadier = Math.abs(s.d7!) < Math.abs(x.d7!) ? s : x;
      return {
        kind: "choice", id: "rival-w5-stable-vs-coin", phase: "conquer", prompt: "Over the last week, which held its value more steadily?",
        choices: shuffleChoices(c.rnd, [s, x].map((y) => ({ id: y.id, label: y.name }))), answer: steadier.id,
        explain: `${s.name} changed ${fmtPct(s.d7!)} while ${x.name} changed ${fmtPct(x.d7!)}. Stablecoins give up the chance of big gains in exchange for staying steady.`,
        table: { columns: ["Coin", "Price", "7 days"], rows: [s, x].map((y) => ({ cells: [y.name, y.price < 2 ? `$${y.price.toFixed(4)}` : usd(y.price), fmtPct(y.d7!)] })) },
        data: c.src([s, x]),
      } satisfies ChoiceStep;
    },
  },
  metricOrder("w5-risk-order", 5, { metric: swing7, prompt: "Order by 7-day swing, wildest first.", col: "7-day swing", show: pct1, ends: ["Wildest", "Calmest"], minRel: 0.15, why: "From wildest to calmest, here is how far each swung this week:" }),
  {
    id: "w5-position", world: 5,
    build: (c) => {
      const x = pickOne(c.rnd, c.coins.filter((y) => hasSpark(y)));
      if (!x) return null;
      const dd = -offPeak7(x)!; if (dd < 2) return null;
      const lose = 1000 * 0.1 * (dd / 100);
      const r = numChoices(c.rnd, lose, [lose * 10, lose * 3, lose / 3], (v) => `About $${v.toFixed(v < 10 ? 2 : 0)}`); if (!r) return null;
      return {
        kind: "choice", id: "rival-w5-position", phase: "conquer", prompt: `Out of $1,000, $100 went into ${x.name} at its 7-day peak. How much has that part lost?`, ...r,
        explain: `The coin is ${fmtPct(-dd)} from its peak, so the $100 part lost about $${lose.toFixed(2)}. The other $900 wasn't touched, which is how a small position keeps a loss small.`, visual: lineOf(x), data: c.src([x]),
      } satisfies ChoiceStep;
    },
  },
  {
    id: "w5-1h-vs-7d", world: 5,
    build: (c) => {
      const set = sample(c.rnd, c.coins.filter((y) => nn(y.h1) && nn(y.d7)), 4); if (set.length < 4) return null;
      const by = [...set].sort((a, b) => Math.abs(b.d7!) - Math.abs(a.d7!)); if (Math.abs(by[0].d7!) - Math.abs(by[1].d7!) < 1) return null;
      return {
        kind: "choice", id: "rival-w5-1h-vs-7d", phase: "conquer", prompt: "Zoom out. Which made the biggest move over 7 days, up or down?",
        choices: set.map((x) => ({ id: x.id, label: x.name })), answer: by[0].id,
        explain: `${by[0].name} moved ${fmtPct(by[0].d7!)} over the week, the biggest move here. The last hour on its own would have hidden that.`,
        table: { columns: ["Coin", "1 hour", "7 days"], rows: set.map((x) => ({ cells: [x.name, fmtPct(x.h1!), fmtPct(x.d7!)] })) },
        data: c.src(set),
      } satisfies ChoiceStep;
    },
  },

  // ===== World 6 · Solana and On-chain =====
  {
    id: "w6-sol-rank", world: 6,
    build: (c) => {
      const sol = c.m.coins.find((x) => x.id === "solana"); if (!sol || !nn(sol.rank)) return null;
      const around = c.m.coins.filter((x) => nn(x.rank) && Math.abs(x.rank - sol.rank!) <= 3);
      const r = sol.rank;
      const opts = [r, r + 2, Math.max(1, r - 2), r + 5].filter((v, i, a) => a.indexOf(v) === i);
      return {
        kind: "choice", id: "rival-w6-sol-rank", phase: "conquer", prompt: "Where does Solana rank by market cap today?",
        choices: opts.sort((a, b) => a - b).map((v) => ({ id: String(v), label: `#${v}` })), answer: String(r),
        explain: `Solana is number ${r} by market cap, worth about ${money(sol.mcap)}. Its neighbours in the table are the coins just above and below it.`,
        table: { columns: ["Coin", "Market cap"], rows: sample(c.rnd, around, around.length).map((x) => ({ cells: [x.name, money(x.mcap)] })), note: "Its neighbours by size, shuffled." },
        data: c.src(around),
      } satisfies ChoiceStep;
    },
  },
  ...(["d7", "d30"] as const).map((k): Tpl => ({
    id: `w6-sol-vs-eth-${k}`, world: 6,
    build: (c) => {
      const s = c.m.coins.find((x) => x.id === "solana"), e = c.m.coins.find((x) => x.id === "ethereum");
      if (!s || !e || !nn(s[k]) || !nn(e[k]) || Math.abs(s[k]! - e[k]!) < 1) return null;
      const best = s[k]! > e[k]! ? s : e;
      return {
        kind: "choice", id: `rival-w6-sol-vs-eth-${k}`, phase: "conquer", prompt: `Solana vs Ethereum over ${k === "d7" ? "7" : "30"} days. Which did better?`,
        choices: [{ id: "solana", label: "Solana" }, { id: "ethereum", label: "Ethereum" }], answer: best.id,
        explain: `Solana changed ${fmtPct(s[k]!)} and Ethereum changed ${fmtPct(e[k]!)}, so ${best.name} did better over this time.`,
        visual: { type: "bars", bars: [s, e].map((x) => ({ label: x.name, value: x[k]!, display: fmtPct(x[k]!) })) },
        data: c.src([s, e]),
      } satisfies ChoiceStep;
    },
  })),
  {
    id: "w6-sol-eth-ratio", world: 6,
    build: (c) => {
      const s = c.m.coins.find((x) => x.id === "solana"), e = c.m.coins.find((x) => x.id === "ethereum");
      if (!s || !e) return null;
      const k = s.price / e.price;
      const r = numChoices(c.rnd, k, [k * 3, k / 3, k * 10], (v) => `About ${v < 0.1 ? v.toFixed(3) : v.toFixed(2)} ETH`); if (!r) return null;
      return {
        kind: "choice", id: "rival-w6-sol-eth-ratio", phase: "conquer", prompt: "Using today's prices, 1 SOL is worth about how much ETH?", ...r,
        explain: `${usd(s.price)} divided by ${usd(e.price)} is about ${k.toFixed(3)}. So with today's prices, one SOL buys about ${k.toFixed(3)} ETH.`,
        table: { columns: ["Coin", "Price"], rows: [s, e].map((x) => ({ cells: [x.name, usd(x.price)] })) },
        data: c.src([s, e]),
      } satisfies ChoiceStep;
    },
  },
  metricPick("w6-eco-biggest", 6, { from: solEco, endpoint: "/coins/markets?category=solana-ecosystem", metric: (x) => x.mcap, hi: true, prompts: ["Solana ecosystem tokens: which is the biggest by market cap?"], show: money, minGap: 1e7, why: (x, v) => `${x.name} is the biggest Solana ecosystem token here, worth about ${money(v)}. The list comes from CoinGecko's Solana ecosystem category.` }),
  metricPick("w6-eco-mover", 6, { from: solEco, endpoint: "/coins/markets?category=solana-ecosystem", metric: (x) => x.h24, hi: true, abs: true, prompts: ["Solana ecosystem: which token moved most in 24 hours, up or down?"], show: fmtPct, minGap: 0.5, why: (x, v) => `${x.name} moved ${fmtPct(v)} in 24 hours, the biggest move among these Solana tokens. We compare the size of the move, up or down.` }),
  metricPick("w6-eco-volume", 6, { from: solEco, endpoint: "/coins/markets?category=solana-ecosystem", metric: (x) => x.vol, hi: true, prompts: ["Solana ecosystem: which token was traded the most today?"], show: money, minGap: 1e6, as: "table", col: "24h volume", why: (x, v) => `${x.name} was traded the most, about ${money(v)} in 24 hours. High volume means it's one of the busiest tokens on Solana today.` }),
  metricPick("w6-eco-ath", 6, { from: solEco, endpoint: "/coins/markets?category=solana-ecosystem", metric: (x) => x.athPct, hi: false, prompts: ["Solana ecosystem: which token is furthest from its all-time high?"], show: fmtPct, minGap: 3, why: (x, v) => `${x.name} is ${fmtPct(v)} from its all-time high, the furthest of these Solana tokens. Many tokens never get back to their old record.` }),
  metricPick("w6-eco-week", 6, { from: solEco, endpoint: "/coins/markets?category=solana-ecosystem", metric: (x) => x.d7, hi: true, prompts: ["Solana ecosystem: which token had the best week?"], show: fmtPct, minGap: 1, as: "table", col: "7 days", why: (x, v) => `${x.name} changed ${fmtPct(v)} in 7 days, the best week among these Solana tokens. A strong week is a fact about the past, not a forecast.` }),
  {
    id: "w6-eco-share", world: 6,
    build: (c) => {
      const eco = solEco(c).slice(0, 6); const sol = eco.find((x) => x.id === "solana"); if (!sol || eco.length < 4) return null;
      const tot = eco.reduce((a, x) => a + x.mcap, 0), s = (sol.mcap / tot) * 100;
      const b = bucket(s, [50, 70, 85, 95], 2.5); if (b < 0) return null;
      const labels = ["Under 50%", "50% to 70%", "70% to 85%", "85% to 95%", "Over 95%"];
      return {
        kind: "choice", id: "rival-w6-eco-share", phase: "conquer", prompt: "Of these big Solana ecosystem tokens together, how much is SOL itself?",
        choices: labels.map((l, i) => ({ id: String(i), label: l })), answer: String(b),
        explain: `SOL is ${pct1(s)} of the ${money(tot)} these tokens are worth together. Solana's own coin is still the biggest part of its ecosystem.`,
        visual: { type: "donut", slices: eco.map((x) => ({ label: x.name, value: x.mcap, display: money(x.mcap) })), note: "Market caps, CoinGecko Solana ecosystem." },
        data: c.src(eco, "/coins/markets?category=solana-ecosystem"),
      } satisfies ChoiceStep;
    },
  },
  {
    id: "w6-sol-line", world: 6,
    build: (c) => {
      const s = c.m.coins.find((x) => x.id === "solana"); if (!s || !hasSpark(s)) return null;
      const sw = swing7(s)!, r = numChoices(c.rnd, sw, [sw * 2.5, sw / 2.5, sw * 4], (v) => `About ${v.toFixed(v < 10 ? 1 : 0)}%`); if (!r) return null;
      return {
        kind: "choice", id: "rival-w6-sol-line", phase: "conquer", prompt: "SOL this week: how big was the swing from its low to its high?", ...r,
        explain: `SOL went from a low of ${usd(Math.min(...s.spark))} to a high of ${usd(Math.max(...s.spark))} this week, a swing of ${pct1(sw)}.`, visual: lineOf(s), data: c.src([s]),
      } satisfies ChoiceStep;
    },
  },
  metricOrder("w6-eco-order", 6, { from: solEco, metric: (x) => x.mcap, prompt: "Order these Solana ecosystem tokens by market cap, biggest first.", col: "Market cap", show: money, ends: ["Biggest", "Smallest"], minRel: 0.1, why: "From biggest to smallest, here are the market caps:" }),
];

/** Every question today's snapshot can fairly support, tagged with its world. */
export function buildPool(day: string, m: RivalMarket): PoolQ[] {
  const stables = m.coins.filter((x) => isStable(x) && !isCopy(x));
  const coins = m.coins.filter((x) => !isStable(x) && !isCopy(x));
  const out: PoolQ[] = [];
  for (const t of TEMPLATES) {
    const src = (cs: { id: string; name: string }[], endpoint = "/coins/markets"): DataSource => ({ provider: "CoinGecko", endpoint, coin: cs.map((x) => x.id).join(","), coinName: cs.map((x) => x.name).join(", "), fetchedAt: m.fetchedAt });
    let step: QuestionStep | null = null;
    try {
      step = t.build({ m, rnd: seeded(`pool:${day}:${t.id}`), coins, stables, src });
    } catch {
      step = null; // a template that can't read today's data is skipped, never guessed
    }
    if (step) out.push({ tpl: t.id, world: t.world, step });
  }
  return out;
}
