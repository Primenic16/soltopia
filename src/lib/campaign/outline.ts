import "server-only";
// The table of contents (owner, 2026-12-11: "a table of contents, showing everything we'll teach").
// Read from the lesson content itself, so it stays in sync when titles change: for each mission,
// the titles of its teaching cards in order ("Meet …" intro cards left out, repeats dropped).
import { cacheLife } from "next/cache";
import type { CampaignIndex } from "./types";
import { readContent } from "./readContent";
import { join } from "node:path";

export type Outline = Record<string, string[]>;

/** Built once from one read of the content and cached (critique 2026-12-12, #9: /play/learn took
 *  30–70 s cold because each of ~70 missions re-read every content file). */
export async function loadOutline(c: CampaignIndex): Promise<Outline> {
  "use cache";
  cacheLife("max");
  const r = await readContent(join(process.cwd(), "content", "campaign"));
  if (!r.ok) throw new Error(`Campaign content has ${r.errors.length} problem(s)`);
  const out: Outline = {};
  const all = c.worlds.flatMap((w) => [...w.missions, ...(w.mastery ? [w.mastery] : [])]);
  for (const m of all) {
    const mission = r.value.missions.get(m.id);
    const titles = (mission?.steps ?? [])
      .filter((s) => s.kind === "card")
      .map((s) => (s as { title: string }).title.trim())
      .filter((t) => t && !/^Meet\b/.test(t));
    out[m.id] = [...new Set(titles)];
  }
  return out;
}
