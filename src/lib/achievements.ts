// Achievements are derived from progression, never stored as granted, so
// they can't be double-awarded or drift out of sync. Only on-chain proofs
// (wallet-signed devnet memos) are stored, in ProgressionState.proofs.
import type { ProgressionState } from "./progression.ts";

export type AchievementCondition =
  | { kind: "missions-cleared"; count: number }
  | { kind: "missions-conquered"; count: number }
  | { kind: "world-complete"; world: string }
  | { kind: "rival-wins"; count: number }
  | { kind: "rival-played"; count: number };

export type AchievementDef = {
  id: string;
  title: string;
  description: string;
  art: string;
  condition: AchievementCondition;
  /** Can be recorded on Solana (devnet) with the player's wallet. */
  onchain?: boolean;
};

/** World completion needs the world's mastery mission id; pass it from the campaign index. */
export type WorldMastery = Record<string, string | null>;

export function isEarned(def: AchievementDef, p: ProgressionState, mastery: WorldMastery): boolean {
  const c = def.condition;
  const missions = Object.values(p.missions);
  const rival = Object.values(p.rival);
  switch (c.kind) {
    case "missions-cleared":
      return missions.length >= c.count;
    case "missions-conquered":
      return missions.filter((m) => m.conquered).length >= c.count;
    case "world-complete": {
      const m = mastery[c.world];
      return Boolean(m && p.missions[m]);
    }
    case "rival-wins":
      return rival.filter((r) => r.outcome === "win").length >= c.count;
    case "rival-played":
      return rival.length >= c.count;
  }
}

/** Exact text written on-chain for an achievement. Verified byte for byte. */
export const achievementMemo = (id: string) => `soltopia:achievement:v1:${id}`;
