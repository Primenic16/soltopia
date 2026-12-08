// The locked cast (STRUCTURE.md §18-20). Do not add characters here.
export type CastId =
  | "sollie"
  | "pennie"
  | "shelly"
  | "mochi"
  | "zuzu"
  | "pip"
  | "bandit"
  | "ravi"
  | "teo"
  | "bruno";

export type Reaction = "correct" | "wrong" | "hint" | "levelup" | "shocked" | "missyou";

export const CAST: Record<CastId, { name: string; role: string }> = {
  sollie: { name: "Sollie", role: "Your guide, a dodo from Mauritius" },
  pennie: { name: "Pennie", role: "Money basics teacher" },
  shelly: { name: "Shelly", role: "Stay safe teacher" },
  mochi: { name: "Professor Mochi", role: "Read charts teacher" },
  zuzu: { name: "Zuzu", role: "Pro tools teacher" },
  pip: { name: "Pip", role: "AI agents teacher" },
  bandit: { name: "Bandit", role: "Your rival in the weekly league" },
  ravi: { name: "Ravi", role: "Seaplane pilot, market weather and gift drops" },
  teo: { name: "Teo", role: "Surfer, host of Live Rounds" },
  bruno: { name: "Bruno", role: "Fisherman, host of Replay your trades" },
};

export const castImg = (id: CastId) => `/art/${id}.webp`;
export const reactionImg = (id: CastId, r: Reaction) => `/art/reactions/${id}_${r}.webp`;
