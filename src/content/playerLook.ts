// The player's look for the character creator (owner, 2026-12-11: 10 hairstyles per base, 4 body builds).
// Flat 2D layers, QC pass 2bafe63. Every layer of one base shares the same canvas, so the creator just
// stacks the build, then the hair, at the same size and position. Files: tools/export_player_web.py.

export type PlayerBase = "female" | "male";

export type PlayerLook = { base: PlayerBase; build: string; hair: string; skin?: string; hairColor?: string };

/**
 * Skin tones and hair colours: the drawn layers are recoloured in the browser (src/lib/recolor.ts),
 * so these need no new art. "as-drawn" keeps the art's own colours.
 */
export type Swatch = { id: string; label: string; rgb: [number, number, number] | null; show: string };
export const SKIN_TONES: Swatch[] = [
  { id: "as-drawn", label: "Golden", rgb: null, show: "#f09040" },
  { id: "porcelain", label: "Porcelain", rgb: [244, 214, 192], show: "#f4d6c0" },
  { id: "fair", label: "Fair", rgb: [236, 196, 166], show: "#ecc4a6" },
  { id: "warm", label: "Warm", rgb: [222, 166, 120], show: "#dea678" },
  { id: "tan", label: "Tan", rgb: [198, 134, 90], show: "#c6865a" },
  { id: "brown", label: "Brown", rgb: [150, 96, 62], show: "#96603e" },
  { id: "deep", label: "Deep", rgb: [110, 68, 44], show: "#6e442c" },
  { id: "ebony", label: "Ebony", rgb: [80, 50, 34], show: "#503222" },
];
export const HAIR_COLORS: Swatch[] = [
  { id: "as-drawn", label: "Dark brown", rgb: null, show: "#5a2a1e" },
  { id: "black", label: "Black", rgb: [28, 20, 18], show: "#1c1412" },
  { id: "brown", label: "Brown", rgb: [120, 80, 50], show: "#785032" },
  { id: "auburn", label: "Auburn", rgb: [150, 62, 34], show: "#963e22" },
  { id: "ginger", label: "Ginger", rgb: [205, 100, 40], show: "#cd6428" },
  { id: "blonde", label: "Blonde", rgb: [226, 184, 96], show: "#e2b860" },
  { id: "platinum", label: "Platinum", rgb: [232, 222, 200], show: "#e8dec8" },
  { id: "grey", label: "Silver", rgb: [170, 170, 176], show: "#aaaab0" },
  { id: "pink", label: "Pink", rgb: [230, 120, 170], show: "#e678aa" },
  { id: "blue", label: "Blue", rgb: [90, 140, 230], show: "#5a8ce6" },
  { id: "mint", label: "Mint", rgb: [60, 200, 150], show: "#3cc896" },
];
export const swatch = (list: Swatch[], id?: string) => list.find((s) => s.id === id) ?? list[0];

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
