import "server-only";
// The table of contents (owner, 2026-12-11: "a table of contents, showing everything we'll teach").
// Read from the lesson content itself, so it stays in sync when titles change: for each mission,
// the titles of its teaching cards in order ("Meet …" intro cards left out, repeats dropped).
import type { CampaignIndex } from "./types";
import { loadMission } from "@/lib/campaign/load";

export type Outline = Record<string, string[]>;

export async function loadOutline(c: CampaignIndex): Promise<Outline> {
  const out: Outline = {};
  const all = c.worlds.flatMap((w) => [...w.missions, ...(w.mastery ? [w.mastery] : [])]);
  for (const m of all) {
    const mission = await loadMission(m.id);
    const titles = (mission?.steps ?? [])
      .filter((s) => s.kind === "card")
      .map((s) => (s as { title: string }).title.trim())
      .filter((t) => t && !/^Meet\b/.test(t));
    out[m.id] = [...new Set(titles)];
  }
  return out;
}
