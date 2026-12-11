// Reads every content file under content/campaign and validates the lot.
// Used by the app loader (server only) and by `npm run content:check`.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Mission } from "../lesson/types.ts";
import type { CampaignIndex, WorldFile } from "./types.ts";
import { buildIndex, parseCampaign, parseMission, parseWorld } from "./validate.ts";

export type ContentBundle = { index: CampaignIndex; missions: Map<string, Mission> };

/** Where content files come from: the disk (default) or an in-memory bundle (the Cloudflare build, which has no disk). */
export type ContentIO = { read(path: string): Promise<string>; list(dir: string): Promise<string[]> };
const diskIO: ContentIO = { read: (p) => readFile(p, "utf8"), list: (d) => readdir(d) };

async function json(io: ContentIO, path: string, rel: string, errs: string[]): Promise<unknown> {
  try {
    return JSON.parse(await io.read(path));
  } catch (e) {
    errs.push(`${rel}: ${e instanceof SyntaxError ? `invalid JSON (${e.message})` : "can't be read"}`);
    return undefined;
  }
}

export async function readContent(root: string, io: ContentIO = diskIO): Promise<{ ok: true; value: ContentBundle } | { ok: false; errors: string[] }> {
  const errs: string[] = [];
  const c = parseCampaign(await json(io, join(root, "campaign.json"), "campaign.json", errs), "campaign.json");
  if (!c.ok) return { ok: false, errors: [...errs, ...c.errors] };

  const worlds = new Map<string, WorldFile>();
  const missions = new Map<string, Mission>();
  for (const wid of c.value.worlds) {
    const rel = `worlds/${wid}/world.json`;
    const raw = await json(io, join(root, "worlds", wid, "world.json"), rel, errs);
    if (raw === undefined) continue;
    const w = parseWorld(raw, rel, wid);
    if (!w.ok) {
      errs.push(...w.errors);
      continue;
    }
    worlds.set(wid, w.value);

    const dir = join(root, "worlds", wid, "missions");
    const files = (await io.list(dir).catch(() => [] as string[])).filter((f) => f.endsWith(".json")).sort();
    for (const f of files) {
      const mrel = `worlds/${wid}/missions/${f}`;
      const mraw = await json(io, join(dir, f), mrel, errs);
      if (mraw === undefined) continue;
      const m = parseMission(mraw, mrel, wid);
      if (!m.ok) {
        errs.push(...m.errors);
        continue;
      }
      if (`${m.value.id}.json` !== f) errs.push(`${mrel}: file name must be "${m.value.id}.json" (its id)`);
      if (missions.has(m.value.id)) errs.push(`${mrel}: mission id "${m.value.id}" is already used in ${missions.get(m.value.id)!.world}`);
      missions.set(m.value.id, m.value);
    }
  }
  if (errs.length) return { ok: false, errors: errs };
  const idx = buildIndex(c.value, worlds, missions);
  return idx.ok ? { ok: true, value: { index: idx.value, missions } } : idx;
}
