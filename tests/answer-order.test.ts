// Lead, 2026-12-13: 374 of 500 lesson questions list the right answer first, so tapping the first answer
// must never be a winning strategy in any mode. Every mode that shows answers must reorder them:
// missions, the Daily Quest, the Rival and skip tests through MissionPlayer (arrangeSteps per attempt),
// and the Arena through /api/arena (arrangeSteps per battle).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { arrangeSteps } from "../src/lib/lesson/arrange.ts";
import type { ChoiceStep, Step } from "../src/lib/lesson/types.ts";

const COMPONENTS = "src/components";
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? files(join(dir, d.name)) : [join(dir, d.name)]));

test("every screen that draws answer choices gets them reordered", () => {
  const drawing = files(COMPONENTS).filter((f) => f.endsWith(".tsx") && readFileSync(f, "utf8").includes("choices.map"));
  for (const f of drawing) {
    const src = readFileSync(f, "utf8");
    if (f.endsWith("MissionPlayer.tsx")) assert.match(src, /arrangeSteps\(mission\.steps/, "MissionPlayer must arrange every attempt");
    else if (f.endsWith("ArenaScreen.tsx")) assert.match(readFileSync("src/app/api/arena/route.ts", "utf8"), /arrangeSteps\(/, "the Arena route must arrange its questions");
    else assert.fail(`${f} draws answer choices without a reorder: send it through MissionPlayer or arrangeSteps`);
  }
  // The other modes reach answers only through MissionPlayer.
  for (const f of ["QuestScreen.tsx", "RivalScreen.tsx", "PlacementRoute.tsx"]) assert.match(readFileSync(join(COMPONENTS, "play", f), "utf8"), /<MissionPlayer/);
});

test("in every world, tapping the first answer is right at most about a third of the time after reordering", () => {
  const root = "content/campaign/worlds";
  for (const world of readdirSync(root)) {
    const dir = join(root, world, "missions");
    const choices: Step[] = readdirSync(dir).flatMap((f) => (JSON.parse(readFileSync(join(dir, f), "utf8")).steps as Step[]).filter((s): s is ChoiceStep => s.kind === "choice"));
    let first = 0;
    let n = 0;
    for (let k = 0; k < 20; k++) {
      for (const s of arrangeSteps(choices, `arena|${world}|${k}`) as ChoiceStep[]) {
        n++;
        if (s.choices[0].id === s.answer) first++;
      }
    }
    assert.ok(first / n < 0.45, `${world}: first answer right ${Math.round((100 * first) / n)}% of the time`);
  }
});
