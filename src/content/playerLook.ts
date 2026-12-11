// The player's look for the character creator (owner, 2026-12-11: 10 hairstyles per base, 4 body builds).
// Flat 2D layers, QC pass 2bafe63. Every layer of one base shares the same canvas, so the creator just
// stacks the build, then the hair, at the same size and position. Files: tools/export_player_web.py.

export type PlayerBase = "female" | "male";

export type PlayerLook = { base: PlayerBase; build: string; hair: string };

type Option = { id: string; label: string };

const FEMALE_BUILDS: Option[] = [
  { id: "slim", label: "Slim" },
  { id: "athletic", label: "Athletic" },
  { id: "curvy", label: "Curvy" },
  { id: "plus", label: "Plus" },
];
const MALE_BUILDS: Option[] = [
  { id: "slim", label: "Slim" },
  { id: "athletic", label: "Athletic" },
  { id: "broad", label: "Broad" },
  { id: "plus", label: "Plus" },
];
const FEMALE_HAIR: Option[] = [
  { id: "low_ponytail", label: "Low ponytail" },
  { id: "sleek_bob", label: "Sleek bob" },
  { id: "long_waves", label: "Long waves" },
  { id: "curly_afro", label: "Curly afro" },
  { id: "box_braids", label: "Box braids" },
  { id: "pixie", label: "Pixie" },
  { id: "space_buns", label: "Space buns" },
  { id: "curtain_bang_shag", label: "Curtain-bang shag" },
  { id: "side_braid", label: "Side braid" },
  { id: "short_coils_fade", label: "Short coils fade" },
];
const MALE_HAIR: Option[] = [
  { id: "textured_short", label: "Textured short" },
  { id: "buzz", label: "Buzz" },
  { id: "curly_top_fade", label: "Curly top fade" },
  { id: "shoulder_locs", label: "Shoulder locs" },
  { id: "man_bun", label: "Man bun" },
  { id: "side_part", label: "Side part" },
  { id: "afro", label: "Afro" },
  { id: "slicked_back", label: "Slicked back" },
  { id: "long_wavy_surfer", label: "Long wavy surfer" },
  { id: "mohawk_lite", label: "Mohawk lite" },
];

export const PLAYER_OPTIONS: Record<PlayerBase, { builds: Option[]; hair: Option[] }> = {
  female: { builds: FEMALE_BUILDS, hair: FEMALE_HAIR },
  male: { builds: MALE_BUILDS, hair: MALE_HAIR },
};

/** Width / height of every creator layer (shared canvas). */
export const LAYER_RATIO = 596 / 1440; // widened from 540 (QC 2026-12-11: plus-build thumb clipped)

export const DEFAULT_LOOK: Record<PlayerBase, PlayerLook> = {
  female: { base: "female", build: "athletic", hair: "low_ponytail" },
  male: { base: "male", build: "athletic", hair: "textured_short" },
};

const num = (list: Option[], id: string) => String(list.findIndex((o) => o.id === id) + 1).padStart(2, "0");

/** The two image layers for a look, bottom first. Unknown ids fall back to the default look. */
export function lookLayers(look: PlayerLook): { build: string; hair: string } {
  const opts = PLAYER_OPTIONS[look.base];
  const def = DEFAULT_LOOK[look.base];
  const build = opts.builds.some((o) => o.id === look.build) ? look.build : def.build;
  const hair = opts.hair.some((o) => o.id === look.hair) ? look.hair : def.hair;
  const dir = `/art/flat/player/${look.base}/creator`;
  return { build: `${dir}/build_${build}.webp`, hair: `${dir}/hair_${num(opts.hair, hair)}_${hair}.webp` };
}
