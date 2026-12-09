// Unlock rules for any campaign size. Pure: derived from the campaign index and
// the player's progression, never stored, so adding missions can't corrupt saves.
//  - World 1 is open. World N opens when world N-1 is complete.
//  - A world is complete when its mastery challenge is cleared
//    (or, if it has none, when all its story missions are cleared).
//  - Inside an open world, story missions open in order.
//  - The mastery challenge opens when every story mission in the world is cleared.
//  - "planned" worlds are shown as coming soon and never open.
import type { ProgressionState } from "../progression.ts";
import type { CampaignIndex, MissionSummary, WorldSummary } from "./types.ts";

export type MissionLock = "locked" | "open" | "done";
export type WorldLock = "coming-soon" | "locked" | "open" | "complete";

export type Unlocks = {
  worlds: Record<string, WorldLock>;
  missions: Record<string, MissionLock>;
  /** The next thing to play, if any (for "Continue" buttons). */
  next: MissionSummary | null;
};

const cleared = (p: ProgressionState, id: string) => Boolean(p.missions[id]);

export function worldComplete(w: WorldSummary, p: ProgressionState): boolean {
  if (w.status !== "live") return false;
  return w.mastery ? cleared(p, w.mastery.id) : w.missions.length > 0 && w.missions.every((m) => cleared(p, m.id));
}

export function computeUnlocks(c: CampaignIndex, p: ProgressionState): Unlocks {
  const worlds: Unlocks["worlds"] = {};
  const missions: Unlocks["missions"] = {};
  let next: MissionSummary | null = null;
  let prevComplete = true;

  for (const w of c.worlds) {
    const open: boolean = w.status === "live" && prevComplete;
    const complete = worldComplete(w, p);
    worlds[w.id] = w.status !== "live" ? "coming-soon" : !open ? "locked" : complete ? "complete" : "open";

    let prevDone = true;
    for (const m of w.missions) {
      missions[m.id] = cleared(p, m.id) ? "done" : open && prevDone ? "open" : "locked";
      prevDone = cleared(p, m.id);
      if (!next && missions[m.id] === "open") next = m;
    }
    if (w.mastery) {
      const allStory = w.missions.every((m) => cleared(p, m.id));
      missions[w.mastery.id] = cleared(p, w.mastery.id) ? "done" : open && allStory ? "open" : "locked";
      if (!next && missions[w.mastery.id] === "open") next = w.mastery;
    }
    prevComplete = open && complete;
  }
  return { worlds, missions, next };
}

/** Mission that follows `id` in play order (next story mission, then the mastery, then the next world's first). */
export function missionAfter(c: CampaignIndex, id: string): MissionSummary | null {
  const order = c.worlds.flatMap((w) => [...w.missions, ...(w.mastery ? [w.mastery] : [])]);
  const i = order.findIndex((m) => m.id === id);
  return i >= 0 ? (order[i + 1] ?? null) : null;
}

export function findSummary(c: CampaignIndex, id: string): MissionSummary | null {
  for (const w of c.worlds) for (const m of [...w.missions, ...(w.mastery ? [w.mastery] : [])]) if (m.id === id) return m;
  return null;
}
