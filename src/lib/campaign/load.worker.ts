import "server-only";
// Cloudflare-build twin of load.ts (SOLTOPIA_TARGET=cloudflare, see next.config.ts).
// A Worker has no disk, so the lessons come from content.generated.json (scripts/bundle-content.mjs),
// read through the same validator as on the web. Keep the exports identical to load.ts.
import { cacheLife } from "next/cache";
import type { Mission } from "@/lib/lesson/types";
import type { CampaignIndex } from "./types";
import { readContent, type ContentIO } from "./readContent";
import files from "./content.generated.json";

const FILES = files as Record<string, string>;
const memoryIO: ContentIO = {
  async read(path) {
    const f = FILES[path];
    if (f === undefined) throw new Error(`missing ${path}`);
    return f;
  },
  async list(dir) {
    const pre = `${dir}/`;
    return Object.keys(FILES).filter((k) => k.startsWith(pre) && !k.slice(pre.length).includes("/")).map((k) => k.slice(pre.length));
  },
};

// One parse of the bundled content per Worker instance (like load.ts).
let once: ReturnType<typeof read> | null = null;
async function read() {
  const r = await readContent("", memoryIO);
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
