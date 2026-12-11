// Character scale (owner, 2026-12-11): "sollie needs to be as big as half a human. that's the rule."
// Sollie's full height is half a human's full height, both standing on the same ground line.
// One place for the rule, so it holds when the player characters arrive.

export const SOLLIE_TO_HUMAN = 0.5;

/** How much of a full standing human each pose image shows, top of head to the image's bottom edge.
 *  The mood poses (hello, think, cheer, wrong, proud) are cut at the waist: about half a body. */
export const HUMAN_VISIBLE: Record<string, number> = {
  hello: 0.5,
  think: 0.5,
  cheer: 0.5,
  wrong: 0.5,
  proud: 0.5,
  full: 1,
};

/** Sollie's image height as a multiple of a human image's height, when both stand on one ground line.
 *  Sollie's art is always his full body. Waist-up human (0.5 visible) → 1, so Sollie is as tall as the picture. */
export function sollieScale(humanPose: string): number {
  return SOLLIE_TO_HUMAN / (HUMAN_VISIBLE[humanPose] ?? 0.5);
}
