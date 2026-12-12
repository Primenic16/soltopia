// Unlock rules for any campaign size. Pure: derived from the campaign index and
// the player's progression, never stored, so adding missions can't corrupt saves.
//  - The first live world is open. A live world opens when the live world
//    before it is complete. "planned" worlds (no content yet) are shown as
//    coming soon and never open, and they don't block the worlds after them.
//  - Passing a world's skip test clears its mastery, so the world is complete;
//    its story missions then all stay open to play in any order.
//  - A world is complete when its mastery challenge is cleared
//    (or, if it has none, when all its story missions are cleared).
//  - Inside an open world, story missions open in order.
//  - The mastery challenge opens when every story mission in the world is cleared.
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

/** Tester mode (owner, 2026-12-11: "give me access to the other lessons so i can test"): in dev
 *  builds only, opening /play?unlock=all opens every live world and mission ("/play?unlock=off"
 *  turns it off). Never on in production, never in tests (no window). Progress is not faked. */
export const TESTER_KEY = "soltopia.unlockAll";
function testerOpen(): boolean {
  if (process.env.NODE_ENV === "production" || typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(TESTER_KEY) === "1";
  } catch {
    return false;
  }
}

/** Judge tour (critique 2026-12-12, #2): /play?demo=1 opens every live world and mission so a
 *  judge can reach the Desk, the Rival and the chart worlds in minutes; /play?demo=0 turns it off.
 *  Works in production too. Progress, scores and achievements are never faked. */
export const DEMO_KEY = "soltopia.demo";
export function demoOn(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(DEMO_KEY) === "1";
  } catch {
    return false;
  }
}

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
    // A world the player already has progress in stays open even if a world was
    // added before it later (e.g. Crypto Basics, added 2026-12-09).
    const started = [...w.missions, ...(w.mastery ? [w.mastery] : [])].some((m) => cleared(p, m.id));
    const open: boolean = w.status === "live" && (prevComplete || started);
    const complete = worldComplete(w, p);
    worlds[w.id] = w.status !== "live" ? "coming-soon" : !open ? "locked" : complete ? "complete" : "open";

    let prevDone = true;
    for (const m of w.missions) {
      missions[m.id] = cleared(p, m.id) ? "done" : open && (prevDone || complete) ? "open" : "locked";
      prevDone = cleared(p, m.id);
      // A world finished by its skip test doesn't hold up "Continue".
      if (!next && !complete && missions[m.id] === "open") next = m;
    }
    if (w.mastery) {
      const allStory = w.missions.every((m) => cleared(p, m.id));
      missions[w.mastery.id] = cleared(p, w.mastery.id) ? "done" : open && allStory ? "open" : "locked";
      if (!next && missions[w.mastery.id] === "open") next = w.mastery;
    }
    // Planned worlds are skipped over: they neither open nor block.
    if (w.status === "live") prevComplete = open && complete;
  }
  if (testerOpen() || demoOn())
    for (const w of c.worlds) {
      if (w.status !== "live") continue;
      if (worlds[w.id] === "locked") worlds[w.id] = "open";
      for (const m of [...w.missions, ...(w.mastery ? [w.mastery] : [])]) if (missions[m.id] === "locked") missions[m.id] = "open";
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
