// Packs content/campaign/**/*.json into one generated JSON file for the Cloudflare build,
// whose server (a Worker) has no disk to read lessons from at run time.
// Output: src/lib/campaign/content.generated.json (git-ignored). Run by `npm run cf:build`.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";

const ROOT = join(process.cwd(), "content", "campaign");
const OUT = join(process.cwd(), "src", "lib", "campaign", "content.generated.json");

async function walk(dir, out) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) await walk(p, out);
    else if (e.name.endsWith(".json")) out[relative(ROOT, p).split("\\").join("/")] = await readFile(p, "utf8");
  }
  return out;
}

const files = await walk(ROOT, {});
await writeFile(OUT, JSON.stringify(files));
console.log(`bundled ${Object.keys(files).length} content files -> ${relative(process.cwd(), OUT)}`);
