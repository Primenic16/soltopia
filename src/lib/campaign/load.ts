import "server-only";
// Server loader for campaign content. Cached for the life of the deployment:
// content ships with the build (restart `next dev` after editing JSON).
import { join } from "node:path";
import { cacheLife } from "next/cache";
import type { Mission } from "@/lib/lesson/types";
import type { CampaignIndex } from "./types";
import { readContent } from "./readContent";

const ROOT = join(process.cwd(), "content", "campaign");

// One read of the content per server process, shared by every loader below
// (each cached loader used to re-read all of it on its first call).
let once: ReturnType<typeof read> | null = null;
async function read() {
  const r = await readContent(ROOT);
  if (!r.ok) throw new Error(`Campaign content has ${r.errors.length} problem(s):\n- ${r.errors.join("\n- ")}`);
  return r.value;
}
function bundle() {
  once ??= read().catch((e) => {
    once = null;
    throw e;
  });
  return once;
}

export async function loadCampaign(): Promise<CampaignIndex> {
  "use cache";
  cacheLife("max");
  return (await bundle()).index;
}

export async function loadMission(id: string): Promise<Mission | null> {
  "use cache";
  cacheLife("max");
  return (await bundle()).missions.get(id) ?? null;
}
