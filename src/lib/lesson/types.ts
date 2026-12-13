// Lesson engine data model. Mission content lives in JSON files under
// content/campaign (see docs/CONTENT_FORMAT.md); src/lib/campaign/validate.ts
// checks those files and turns them into these types. No UI code per mission.
import type { Candle } from "../market/candles";

export type Phase = "learn" | "practise" | "conquer";

export type Choice = { id: string; label: string };

/** A teaching card: text plus an optional art slot (filled when approved art arrives). */
export type CardStep = {
  kind: "card";
  id: string;
  phase: Phase;
  title: string;
  body: string;
  /** Optional "Why it matters" line, shown on its own line under the body. */
  why?: string;
  /** Optional mentor line for this card (first card of a mission); defaults to the world mentor's lesson line. */
  say?: string;
  /** Who says `say`: the world mentor (default), Sollie or Arnold. */
  who?: "mentor" | "sollie" | "arnold";
  /** Asset id from src/content/assets.ts. Shows a placeholder until the file exists. */
  art?: string;
  /** Optional small chart drawn from data on the card (e.g. a labelled candle). */
  demo?: CandleDemo;
  /** Real, official links (e.g. wallet websites), shown as a list under the text. https only. */
  links?: CardLink[];
  /** Optional "what do you already know?" check: no wrong answer, the mentor replies to the pick. */
  ask?: CardAsk;
  /** A real historical image (photo, NFT, document) shown on a retro TV. File in public/history/. */
  tv?: CardTv;
};

/** Real image with its credit: `src` is "/history/<name>.(jpg|png|webp)", `sourceUrl` is where it came from (licence page). */
export type CardTv = { src: string; alt: string; credit: string; sourceUrl: string; caption?: string };

/** A level check on a card. Not scored. An option with `skipTest` offers the world's skip test. */
export type CardAsk = { prompt: string; options: { label: string; reply: string; skipTest?: boolean }[] };

export type CardLink = { name: string; url: string; note: string };

/** A drawn example candle for teaching. Clearly marked as an illustration in the UI. */
export type CandleDemo = { illustration: true; candles: Candle[]; labels?: boolean };

/** Multiple choice. */
export type ChoiceStep = {
  kind: "choice";
  id: string;
  phase: Phase;
  prompt: string;
  choices: Choice[];
  answer: string;
  explain: string;
  /** Present on questions built from live CoinGecko data. */
  data?: DataSource;
  /** Optional chart shown above the question (real candles for live questions). */
  chart?: ChartSpec;
  /** The real numbers the question is about, shown above the answers so the player can read them. */
  table?: DataTable;
  /** A real chart of the data (bars, line or donut), shown above the answers. */
  visual?: Visual;
};

/**
 * Charts drawn from real data for live questions. Values are raw numbers;
 * `display` is the label printed on the chart.
 */
export type Visual =
  | { type: "bars"; bars: { label: string; value: number; display: string }[]; note?: string }
  | { type: "line"; points: { label: string; value: number }[]; unit: "$" | "%"; note?: string }
  | { type: "donut"; slices: { label: string; value: number; display: string }[]; note?: string }
  /** A 0-100 dial, e.g. CoinGecko's Fear & Greed index. */
  | { type: "gauge"; value: number; label: string; note?: string }
  /** A numbered list, most first, e.g. CoinGecko's trending searches. */
  | { type: "rank"; items: string[]; note?: string };

/** Fields every question has. */
type QuestionBase = {
  id: string;
  phase: Phase;
  prompt: string;
  explain: string;
  data?: DataSource;
  visual?: Visual;
  table?: DataTable;
};

/** Tap a left item, then its partner on the right. `pairs` are the right pairings; the right column is shuffled on screen. */
export type MatchStep = QuestionBase & { kind: "match"; pairs: { left: string; right: string }[]; answer?: never };

/** Tap the items in the right order. `items` is the right order; they're shuffled on screen. */
export type OrderStep = QuestionBase & { kind: "order"; items: string[]; /** e.g. "Biggest" … "Smallest" */ ends?: [string, string]; answer?: never };

/** A sentence with blanks (`___`). Tap a word for each blank, in order. */
export type FillStep = QuestionBase & { kind: "fill"; text: string; options: string[]; answer: string[] };

/** Tap the right bar on a real bar chart. `answer` is the bar index. */
export type BarPickStep = QuestionBase & { kind: "bar-pick"; bars: { label: string; value: number; display: string }[]; answer: number };

/**
 * A small table of real data shown with a live question. `bar` (0 to 1) draws
 * a bar under the row so sizes can be compared at a glance.
 */
export type DataTable = {
  columns: string[];
  rows: { cells: string[]; bar?: number }[];
  /** Short line under the table, e.g. where the data is from or what the bars show. */
  note?: string;
};

/** Tap a candle on the chart. `answer` is the candle index. */
export type ChartPickStep = {
  kind: "chart-pick";
  id: string;
  phase: Phase;
  prompt: string;
  chart: ChartSpec;
  answer: number;
  explain: string;
  data?: DataSource;
};

export type ChartSpec = {
  candles: Candle[];
  /** Index of a candle to ring on the chart. */
  highlight?: number;
  /** True for hand-made teaching examples, false for real market data. */
  illustration: boolean;
  /** Real chart whose coin is kept secret until the player answers (so the name can't give the trend away). */
  nameHidden?: boolean;
};

/** Where a live question's numbers came from. Shown to the player. */
export type DataSource = {
  provider: "CoinGecko";
  endpoint: string;
  coin: string;
  coinName: string;
  candleSize?: string;
  /** ISO time the server fetched the data. */
  fetchedAt: string;
};

/** Placeholder for the real-data challenge. The player swaps it for live steps fetched from /api/challenge. */
export type LiveStep = {
  kind: "live";
  id: string;
  phase: "conquer";
  challenge: LiveChallengeId;
  title: string;
  intro: string;
  /** Which coin, search or category the challenge looks at (one of LIVE_FOCUS[challenge]). */
  focus?: string;
};

/** Real-data challenges the server can build. Add one here + in /api/challenge to use it in any mission. */
export const LIVE_CHALLENGE_IDS = ["price-or-cap", "market-pulse", "candle-reader", "trend-spotter", "coin-ranking", "supply-check", "stablecoin-peg", "range-finder", "moving-average", "volatility-check", "global-market", "percent-change", "network-check", "token-address", "exchange-check", "ticker-check", "hype-check", "category-size", "pool-check", "onchain-activity"] as const;
export type LiveChallengeId = (typeof LIVE_CHALLENGE_IDS)[number];

/** Allowed focus values per challenge; the first is the default. Only these reach CoinGecko. */
export const LIVE_FOCUS: Partial<Record<LiveChallengeId, readonly string[]>> = {
  "network-check": ["usd-coin", "tether"],
  "token-address": ["usd-coin", "tether"],
  "exchange-check": ["exchanges", "custody"],
  "ticker-check": ["pepe", "bonk", "shiba"],
  "hype-check": ["meme-token", "solana-meme-coins"],
  "category-size": ["ecosystem", "defi", "nft", "staking"],
};

export type QuestionStep = ChoiceStep | ChartPickStep | MatchStep | OrderStep | FillStep | BarPickStep;
export type Step = CardStep | QuestionStep | LiveStep;

export type MissionKind = "story" | "mastery";

export type Mission = {
  id: string;
  /** World id this mission belongs to (set by the loader from the folder). */
  world: string;
  kind: MissionKind;
  title: string;
  goal: string;
  steps: Step[];
};

export const QUESTION_KINDS = ["choice", "chart-pick", "match", "order", "fill", "bar-pick"] as const;
export const isQuestion = (s: Step): s is QuestionStep => (QUESTION_KINDS as readonly string[]).includes(s.kind);
