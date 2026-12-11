// Syllabus numbering (owner, 2026-12-11: "rename everything 1.1, 1.2, etc... just like a school
// curriculum"): world number, dot, mission number. The mastery challenge is "1.M".
// Numbers come from the campaign order, never from mission titles.
import type { MissionSummary } from "./types";

export function missionCode(worldNum: number, m: Pick<MissionSummary, "num" | "kind">): string {
  return m.kind === "mastery" ? `${worldNum}.M` : `${worldNum}.${m.num}`;
}
