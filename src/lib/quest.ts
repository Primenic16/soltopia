// Daily Quest (owner, 2026-12-11): every day, 8–10 random questions mixed from everything the
// player has learned so far. Only questions from missions they've cleared, so nothing untaught.
// Same picks all day for the same player (seeded by the day), new mix tomorrow.
import type { Mission, QuestionStep, Step } from "./lesson/types.ts";

export const QUEST_MIN = 8;
export const QUEST_MAX = 10;

const isQuestion = (s: Step): s is QuestionStep => s.kind !== "card" && s.kind !== "live";

/** Small seeded random (mulberry32), so a day's quest doesn't change on reload. */
function rng(seedText: string) {
  let a = 2166136261;
  for (const ch of seedText) a = Math.imul(a ^ ch.charCodeAt(0), 16777619);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(xs: T[], rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export type QuestPick = { step: QuestionStep; missionId: string; world: string };

/**
 * Picks the day's questions from the cleared missions: takes turns between worlds, then between
 * missions inside a world, so the mix covers as many topics as possible.
 * Static questions only (no live market steps, which need fresh data).
 */
export function pickQuest(missions: Mission[], cleared: Set<string>, day: string, seed = ""): QuestPick[] {
  const rand = rng(`${day}|${seed}`);
  const byWorld = new Map<string, QuestPick[][]>();
  for (const m of missions) {
    if (!cleared.has(m.id)) continue;
    const qs = m.steps.filter(isQuestion).map((step) => ({ step, missionId: m.id, world: m.world }));
    if (qs.length) byWorld.set(m.world, [...(byWorld.get(m.world) ?? []), shuffle(qs, rand)]);
  }
  const total = [...byWorld.values()].flat(2).length;
  const want = Math.min(total, QUEST_MIN + Math.floor(rand() * (QUEST_MAX - QUEST_MIN + 1)));
  const worlds = shuffle([...byWorld.values()].map((ms) => shuffle(ms, rand)), rand);
  const out: QuestPick[] = [];
  for (let round = 0; out.length < want; round++) {
    let took = false;
    for (const ms of worlds) {
      if (out.length >= want) break;
      const m = ms[round % ms.length];
      const q = m.shift();
      if (q) {
        out.push(q);
        took = true;
      } else {
        // That mission is used up; try the world's others.
        const other = ms.find((x) => x.length);
        if (other) {
          out.push(other.shift()!);
          took = true;
        }
      }
    }
    if (!took) break;
  }
  // Unique ids inside the quest (two missions can both have a step "q1").
  return shuffle(out, rand).map((p) => ({ ...p, step: { ...p.step, id: `${p.missionId}:${p.step.id}` } }));
}
