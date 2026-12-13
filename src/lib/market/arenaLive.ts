// Live questions for mentor fights (owner 2026-12-13, via the lead): 2 or 3 of the 7 questions come from
// CoinGecko data fetched on the server a few minutes ago. Facts as of the snapshot only: no predictions,
// no advice. If the data is older than LIVE_MAX_AGE_MS, missing or too close to call, a question is
// skipped, and the fight simply uses lesson questions instead.
import type { ChoiceStep, DataSource } from "../lesson/types.ts";
import { rng } from "../lesson/arrange.ts";

export type LiveCoin = { id: string; name: string; symbol: string; mcap: number; h24: number | null };
export type ArenaLiveData = {
  /** /coins/markets rows and when they were fetched. */
  markets: { coins: LiveCoin[]; fetchedAt: string } | null;
  /** /global: BTC dominance (%) and CoinGecko's Fear & Greed index (0-100). */
  global: { btcDominance: number; fearGreed: { value: number } | null; fetchedAt: string } | null;
  /** /search/trending, most searched first. */
  trending: { coins: { id: string; name: string; symbol: string }[]; fetchedAt: string } | null;
};

/** Data older than this is not used (lead 2026-12-13: "older than about 15 minutes"). */
export const LIVE_MAX_AGE_MS = 15 * 60 * 1000;
/** How many live questions a fight gets, when the data allows. */
export const LIVE_MIN = 2;
export const LIVE_MAX = 3;

type Src = { endpoint: string; fetchedAt: string };
type Tpl = { id: string; build: (d: Fresh, rand: () => number, world: number) => ChoiceStep | null };
type Fresh = { markets: ArenaLiveData["markets"]; global: ArenaLiveData["global"]; trending: ArenaLiveData["trending"] };

const fresh = (at: string | undefined, now: Date) => {
  const t = at ? Date.parse(at) : NaN;
  return Number.isFinite(t) && now.getTime() - t <= LIVE_MAX_AGE_MS && t <= now.getTime() + 60_000;
};
const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const hhmm = (iso: string) => `${iso.slice(11, 16)} UTC`;

function shuffle<T>(xs: T[], rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function step(id: string, prompt: string, labels: string[], right: number, explain: string, src: Src, coin: { id: string; name: string }): ChoiceStep | null {
  if (new Set(labels).size !== labels.length || right < 0 || right >= labels.length) return null;
  const data: DataSource = { provider: "CoinGecko", endpoint: src.endpoint, coin: coin.id, coinName: coin.name, fetchedAt: src.fetchedAt };
  return { kind: "choice", id: `live:${id}`, phase: "conquer", prompt, choices: labels.map((label, i) => ({ id: `c${i}`, label })), answer: `c${right}`, explain, data };
}

/** Coins we like to ask about: the owner's featured coins, then the rest. */
const FEATURED = ["bitcoin", "solana", "ethereum", "binancecoin", "hyperliquid"];

const TEMPLATES: Record<string, Tpl> = {
  // "Which of these has the bigger market cap right now?" Three coins whose caps are clearly apart (25%+).
  mcap: {
    id: "mcap",
    build: ({ markets }, rand) => {
      const cs = (markets?.coins ?? []).filter((c) => ok(c.mcap) && c.mcap > 0);
      for (let tries = 0; tries < 6; tries++) {
        const pick = shuffle(cs, rand).slice(0, 3).sort((a, b) => b.mcap - a.mcap);
        if (pick.length < 3 || pick[1].mcap > pick[0].mcap * 0.8) continue;
        const shown = shuffle(pick, rand);
        const top = pick[0];
        return step("mcap", "Which of these has the biggest market cap right now?", shown.map((c) => `${c.name} (${c.symbol.toUpperCase()})`), shown.indexOf(top), `At ${hhmm(markets!.fetchedAt)}, CoinGecko listed ${top.name} with the biggest market cap of the three.`, { endpoint: "/coins/markets", fetchedAt: markets!.fetchedAt }, top);
      }
      return null;
    },
  },
  // "Did SOL go up or down in the last 24h?" Skipped when the move is under 0.5% (too close to call).
  move: {
    id: "move",
    build: ({ markets }, rand, world) => {
      const cs = (markets?.coins ?? []).filter((c) => ok(c.h24) && Math.abs(c.h24) >= 0.5);
      // Ravi's world is Solana: he asks about SOL when its move is clear.
      const sol = cs.filter((c) => c.id === "solana");
      const pref = world === 6 && sol.length ? sol : cs.filter((c) => FEATURED.includes(c.id));
      const c = (pref.length ? pref : cs)[Math.floor(rand() * (pref.length || cs.length))];
      if (!c) return null;
      const up = (c.h24 as number) > 0;
      return step("move", `Did ${c.symbol.toUpperCase()} go up or down in the last 24 hours?`, ["Up", "Down"], up ? 0 : 1, `At ${hhmm(markets!.fetchedAt)}, CoinGecko showed ${c.name} ${up ? "up" : "down"} ${Math.abs(c.h24 as number).toFixed(1)}% over 24 hours.`, { endpoint: "/coins/markets", fetchedAt: markets!.fetchedAt }, c);
    },
  },
  // "Which coin is #1 on CoinGecko trending now?" The others come from lower down the same list (4th and below).
  trending: {
    id: "trending",
    build: ({ trending }, rand) => {
      const cs = trending?.coins ?? [];
      if (cs.length < 6) return null;
      const top = cs[0];
      const others = shuffle(cs.slice(3), rand).filter((c) => c.name !== top.name).slice(0, 2);
      if (others.length < 2) return null;
      const shown = shuffle([top, ...others], rand);
      return step("trending", "Which coin is #1 on CoinGecko's trending list right now?", shown.map((c) => c.name), shown.indexOf(top), `At ${hhmm(trending!.fetchedAt)}, ${top.name} was the most searched coin on CoinGecko. Trending means searched, not good or safe.`, { endpoint: "/search/trending", fetchedAt: trending!.fetchedAt }, top);
    },
  },
  // "Is today's Fear & Greed closer to Fear or Greed?" Skipped from 45 to 55 (too close to call).
  feargreed: {
    id: "feargreed",
    build: ({ global }) => {
      const v = global?.fearGreed?.value;
      if (!ok(v) || (v > 45 && v < 55)) return null;
      const greed = v >= 55;
      return step("feargreed", "Is CoinGecko's Fear & Greed index closer to Fear or to Greed right now?", ["Fear", "Greed"], greed ? 1 : 0, `At ${hhmm(global!.fetchedAt)}, the index read ${Math.round(v)} out of 100. Below 50 leans fear, above 50 leans greed. It describes the mood, not what comes next.`, { endpoint: "/global", fetchedAt: global!.fetchedAt }, { id: "market", name: "Crypto market" });
    },
  },
  // "Roughly what is BTC dominance?" Bands, skipped within 1.5 points of a band edge.
  dominance: {
    id: "dominance",
    build: ({ global }) => {
      const v = global?.btcDominance;
      const edges = [40, 50, 60];
      if (!ok(v) || edges.some((e) => Math.abs(v - e) < 1.5)) return null;
      const labels = ["Under 40%", "40% to 50%", "50% to 60%", "Over 60%"];
      const band = edges.filter((e) => v >= e).length;
      return step("dominance", "Roughly what share of the whole crypto market is Bitcoin right now?", labels, band, `At ${hhmm(global!.fetchedAt)}, CoinGecko put Bitcoin's share (BTC dominance) at ${v.toFixed(1)}%.`, { endpoint: "/global", fetchedAt: global!.fetchedAt }, { id: "bitcoin", name: "Bitcoin" });
    },
  },
};

/** Each mentor's world asks its own kind of live question first (World 1 basics ... World 6 Solana). */
const BY_WORLD: Record<number, string[]> = {
  1: ["mcap", "dominance", "move"],
  2: ["trending", "move", "mcap"],
  3: ["move", "mcap", "feargreed", "dominance"],
  4: ["move", "dominance", "feargreed"],
  5: ["feargreed", "move", "dominance"],
  6: ["move", "mcap", "trending"],
};

/**
 * 2 or 3 live questions for a mentor fight in world `worldNum` (1-6), or none when the data is missing or
 * stale. Seeded, so a fight's questions stay put. Answers are shuffled again by arrangeSteps in the route.
 */
export function buildArenaLive(d: ArenaLiveData | null, worldNum: number, seed: string, now: Date): ChoiceStep[] {
  if (!d) return [];
  const f: Fresh = {
    markets: d.markets && fresh(d.markets.fetchedAt, now) ? d.markets : null,
    global: d.global && fresh(d.global.fetchedAt, now) ? d.global : null,
    trending: d.trending && fresh(d.trending.fetchedAt, now) ? d.trending : null,
  };
  const rand = rng(`arena-live|${worldNum}|${seed}`);
  const want = LIVE_MIN + Math.floor(rand() * (LIVE_MAX - LIVE_MIN + 1));
  const order = [...(BY_WORLD[worldNum] ?? []), ...Object.keys(TEMPLATES)].filter((id, i, a) => a.indexOf(id) === i);
  const out: ChoiceStep[] = [];
  for (const id of order) {
    if (out.length >= want) break;
    const s = TEMPLATES[id].build(f, rand, worldNum);
    if (s) out.push(s);
  }
  return out;
}
