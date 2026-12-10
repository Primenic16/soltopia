// What the Home screen shows, derived from the campaign and the save. Pure, so any
// campaign size works and nothing here is ever stored or made up.
import type { ProgressionState } from "./progression.ts";
import type { CampaignIndex, MissionSummary, WorldSummary } from "./campaign/types.ts";
import { computeUnlocks, type WorldLock } from "./campaign/unlocks.ts";

export type WorldCard = {
  world: WorldSummary;
  state: WorldLock;
  /** Story missions cleared / in the world (the mastery challenge is counted apart). */
  done: number;
  total: number;
  masteryDone: boolean;
};

export type HomeData = {
  worlds: WorldCard[];
  /** Everything playable that is cleared, story and mastery, across live worlds. */
  cleared: number;
  playable: number;
  /** The next thing to play and its world; null when everything live is cleared. */
  next: { mission: MissionSummary; world: WorldSummary } | null;
  /** True before the first mission is ever cleared ("Start" instead of "Continue"). */
  fresh: boolean;
};

export function homeData(c: CampaignIndex, p: ProgressionState): HomeData {
  const u = computeUnlocks(c, p);
  let cleared = 0;
  let playable = 0;
  const worlds = c.worlds.map((w): WorldCard => {
    const done = w.missions.filter((m) => p.missions[m.id]).length;
    const masteryDone = Boolean(w.mastery && p.missions[w.mastery.id]);
    if (w.status === "live") {
      playable += w.missions.length + (w.mastery ? 1 : 0);
      cleared += done + (masteryDone ? 1 : 0);
    }
    return { world: w, state: u.worlds[w.id], done, total: w.missions.length, masteryDone };
  });
  const nextWorld = u.next ? c.worlds.find((w) => w.id === u.next!.world) : undefined;
  return {
    worlds,
    cleared,
    playable,
    next: u.next && nextWorld ? { mission: u.next, world: nextWorld } : null,
    fresh: Object.keys(p.missions).length === 0,
  };
}
