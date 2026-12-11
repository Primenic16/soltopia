import "server-only";
// Store-build twin of load.ts (SOLTOPIA_TARGET=mobile, see next.config.ts).
// A static export can't use "use cache", and it doesn't need to: every page renders once at build time,
// so a plain memo gives the same result. Keep the exports identical to load.ts.
import { join } from "node:path";
import type { Mission } from "@/lib/lesson/types";
import type { CampaignIndex } from "./types";
import { readContent } from "./readContent";

const ROOT = join(process.cwd(), "content", "campaign");

let memo: ReturnType<typeof bundle> | null = null;
async function bundle() {
  const r = await readContent(ROOT);
  if (!r.ok) throw new Error(`Campaign content has ${r.errors.length} problem(s):\n- ${r.errors.join("\n- ")}`);
  return r.value;
}
const once = () => (memo ??= bundle());

export async function loadCampaign(): Promise<CampaignIndex> {
  return (await once()).index;
}

export async function loadMission(id: string): Promise<Mission | null> {
  return (await once()).missions.get(id) ?? null;
}
