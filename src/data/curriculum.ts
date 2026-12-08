// Course data from CURRICULUM.md (5 lands, one teacher each).
// Each unit = 4 lessons + a Chart Challenge. Live features are single stops.
// Lesson content comes later; titles below are placeholders.
// Rule for all text: only what already happened. No "buy", "sell" or predictions.
import type { CastId } from "./cast";

export type StepKind = "lesson" | "challenge" | "live";

export interface Step {
  id: string;
  title: string;
  kind: StepKind;
}

export interface Unit {
  id: string;
  landId: LandId;
  title: string;
  live?: boolean; // a live feature (Rug or Legit, Replay, Live Rounds)
  steps: Step[];
}

export type LandId = "bazaar" | "lifeguard" | "lighthouse" | "dunes" | "crater";

export interface Land {
  id: LandId;
  num: number;
  topic: string; // Money basics…
  place: string; // The Bazaar…
  teacher: CastId;
  welcome: string; // what the teacher says when you arrive
  units: Unit[];
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

function unit(landId: LandId, title: string, live = false): Unit {
  const id = `${landId}-${slug(title)}`;
  const steps: Step[] = live
    ? [{ id: `${id}-live`, title, kind: "live" }]
    : [
        { id: `${id}-l1`, title: "Lesson 1", kind: "lesson" },
        { id: `${id}-l2`, title: "Lesson 2", kind: "lesson" },
        { id: `${id}-l3`, title: "Lesson 3", kind: "lesson" },
        { id: `${id}-l4`, title: "Lesson 4", kind: "lesson" },
        { id: `${id}-cc`, title: "Chart Challenge", kind: "challenge" },
      ];
  return { id, landId, title, live, steps };
}

const units = (landId: LandId, titles: (string | [string, "live"])[]) =>
  titles.map((t) => (Array.isArray(t) ? unit(landId, t[0], true) : unit(landId, t)));

export const LANDS: Land[] = [
  {
    id: "bazaar",
    num: 1,
    topic: "Money basics",
    place: "The Bazaar",
    teacher: "pennie",
    welcome:
      "Welcome to the Bazaar! Every stall here has a price. Let's find out what money and price really are.",
    units: units("bazaar", [
      "What is money and price",
      "Bitcoin",
      "Blockchain",
      "Coins vs tokens",
      "Market cap, supply, volume",
      "Categories",
    ]),
  },
  {
    id: "lifeguard",
    num: 2,
    topic: "Stay safe",
    place: "Lifeguard Beach",
    teacher: "shelly",
    welcome:
      "Lifeguard Beach! Before you swim, learn the flags. I'll show you how to keep your wallet safe and spot a scam early.",
    units: units("lifeguard", [
      "Wallets",
      "Seed phrase",
      "Exchange vs your own wallet",
      "Spot a scam",
      "Solana pools and liquidity",
      "Holders",
      ["Rug or Legit", "live"],
    ]),
  },
  {
    id: "lighthouse",
    num: 3,
    topic: "Read charts",
    place: "The Lighthouse",
    teacher: "mochi",
    welcome:
      "From up here I watch every wave. Prices move in waves too. Let's learn to read them, one candle at a time.",
    units: units("lighthouse", [
      "Candles",
      "Timeframes",
      "Volume",
      "Trends",
      "Support",
      "Resistance",
      "Trendlines",
      "Breakouts",
      "Candle patterns",
      "Chart patterns",
    ]),
  },
  {
    id: "dunes",
    num: 4,
    topic: "Pro tools",
    place: "Rainbow Dunes",
    teacher: "zuzu",
    welcome:
      "Welcome to Rainbow Dunes! Indicators are just lines and colours painted on a chart. Grab a brush, I make it look easy.",
    units: units("dunes", [
      "Moving averages",
      "Bollinger Bands",
      "RSI",
      "MACD",
      "Fibonacci",
      "Risk and stops",
      "Journal",
      ["Replay your trades", "live"],
      ["Live Rounds", "live"],
    ]),
  },
  {
    id: "crater",
    num: 5,
    topic: "AI agents",
    place: "The Crater Lab",
    teacher: "pip",
    welcome:
      "Beep boop! Welcome to the Crater Lab. Let's see how AI agents read live market data, and where their limits are.",
    units: units("crater", [
      "What an AI agent is",
      "How agents read live market data",
      "Let an agent watch a chart",
      "Set limits and alerts",
      "Never give an agent your keys",
      "Spot fake AI trading bots",
    ]),
  },
];

export const ALL_UNITS: Unit[] = LANDS.flatMap((l) => l.units);

/** Every step in order: one map stop each. */
export interface PathStep extends Step {
  unit: Unit;
  unitIndex: number; // index in ALL_UNITS
  indexInUnit: number;
}
export const ALL_STEPS: PathStep[] = ALL_UNITS.flatMap((unit, unitIndex) =>
  unit.steps.map((s, indexInUnit) => ({ ...s, unit, unitIndex, indexInUnit })),
);
export const landOf = (u: Unit) => LANDS.find((l) => l.id === u.landId)!;

// Who hosts each live feature (STRUCTURE.md §18-20)
export const LIVE_HOST: Record<string, CastId> = {
  "Rug or Legit": "shelly",
  "Replay your trades": "bruno",
  "Live Rounds": "teo",
};
