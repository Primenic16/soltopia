import "server-only";
// The table of contents (owner, 2026-12-11: "a table of contents, showing everything we'll teach").
// Read from the lesson content itself, so it stays in sync when titles change: for each mission,
// the titles of its teaching cards in order ("Meet …" intro cards left out, repeats dropped).
import type { CampaignIndex } from "./types";
// Through the shared loader, not readContent directly: the store build (static export) and the
// Cloudflare build (no disk) each swap in their own loader (next.config.ts), and load.ts reads the
// content once per process, so ~70 lookups here are cheap (critique 2026-12-12, #9 stays fixed).
import { loadMission } from "@/lib/campaign/load";

export type Outline = Record<string, string[]>;

/** Built from one read of the content (critique 2026-12-12, #9: /play/learn took 30–70 s cold
 *  when each of ~70 missions re-read every content file; the loaders now read it once). */
export async function loadOutline(c: CampaignIndex): Promise<Outline> {
  const out: Outline = {};
  const all = c.worlds.flatMap((w) => [...w.missions, ...(w.mastery ? [w.mastery] : [])]);
  const missions = new Map((await Promise.all(all.map(async (m) => [m.id, await loadMission(m.id)] as const))));
  for (const m of all) {
    const mission = missions.get(m.id);
    const titles = (mission?.steps ?? [])
      .filter((s) => s.kind === "card")
      .map((s) => (s as { title: string }).title.trim())
      .filter((t) => t && !/^Meet\b/.test(t));
    out[m.id] = [...new Set(titles)];
  }
  return out;
}
