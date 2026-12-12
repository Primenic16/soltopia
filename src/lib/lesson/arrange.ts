// Answer order for one attempt at a mission (critique 2026-12-12, #3: the right
// answer was option A 13 times out of 14). Content keeps the right answer wherever
// the author wrote it; this reorders multiple-choice options and fill-the-gap chips
// once per attempt, from a seed, so the order stays put while you play.
// Right answers are spread over the positions on purpose: across a mission's choice
// questions they rotate through the slots in a seeded order, so no slot can hold
// most of them. The A/B/C letters come from a CSS counter, so they re-letter
// themselves after the reorder.
import type { ChoiceStep, FillStep, Step } from "./types.ts";

/** A small seeded random generator (FNV-1a hash of the seed, then xorshift). */
export function rng(seed: string): () => number {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  if (h === 0) h = 1;
  return () => {
    h ^= h << 13;
    h >>>= 0;
    h ^= h >>> 17;
    h ^= h << 5;
    h >>>= 0;
    return h / 4294967296;
  };
}

function shuffled<T>(list: T[], rand: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Put the right choice at `slot` and shuffle the others around it. */
function placeChoice(step: ChoiceStep, slot: number, rand: () => number): ChoiceStep {
  const right = step.choices.find((c) => c.id === step.answer);
  if (!right) return step;
  const others = shuffled(
    step.choices.filter((c) => c !== right),
    rand,
  );
  others.splice(Math.min(slot, others.length), 0, right);
  return { ...step, choices: others };
}

function shuffleFill(step: FillStep, rand: () => number): FillStep {
  if (step.options.length < 2) return step;
  let options = shuffled(step.options, rand);
  // Never leave the first gap's word as the first chip if there is another order.
  if (options[0] === step.answer[0]) options = [...options.slice(1), options[0]];
  return { ...step, options };
}

/**
 * The steps of one attempt, with choices and gap chips reordered.
 * Same seed, same order. Pass the mission id plus something that changes per attempt.
 */
export function arrangeSteps(steps: Step[], seed: string): Step[] {
  const rand = rng(seed);
  // Slots for the right answers, rotated in a seeded order (per number of options).
  const cycles = new Map<number, { order: number[]; k: number }>();
  const nextSlot = (n: number) => {
    let c = cycles.get(n);
    if (!c) {
      c = { order: shuffled(
        Array.from({ length: n }, (_, i) => i),
        rand,
      ), k: 0 };
      cycles.set(n, c);
    }
    const slot = c.order[c.k % n];
    c.k++;
    if (c.k % n === 0) c.order = shuffled(c.order, rand);
    return slot;
  };
  return steps.map((s) => {
    if (s.kind === "choice" && s.choices.length > 1) return placeChoice(s, nextSlot(s.choices.length), rand);
    if (s.kind === "fill") return shuffleFill(s, rand);
    return s;
  });
}

/** A fresh seed for one attempt (client only: call it after hydration). */
export const attemptSeed = (missionId: string) => `${missionId}:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 8)}`;
