// The player's look for the character creator (owner, 2026-12-11: 10 hairstyles per base, 4 body builds).
// Flat 2D layers, QC pass 2bafe63. Every layer of one base shares the same canvas, so the creator just
// stacks the build, then the hair, at the same size and position. Files: tools/export_player_web.py.

import { OUTFITS_READY, outfitLayers, type Wear } from "./outfits.ts";

export type PlayerBase = "female" | "male";

export type PlayerLook = {
  base: PlayerBase;
  build: string;
  hair: string;
  skin?: string;
  hairColor?: string;
  /** Old shop: a CLOTHES id; none = the drawn tee and shorts. Replaced by `wear` once OUTFITS_READY. */
  outfit?: string;
  /** Clothes shop: one item per slot (content/outfits.ts). Missing = the default outfit. */
  wear?: Wear;
};

/**
 * Clothes (character designer, ee99086): one layer per base and build, the same for every skin,
 * drawn over the build and under the hair. Bought in the shop with $TOPIA (owned id: `clothes:<id>`).
 * Prices are game money only and easy to tune here.
 */
export type ClothesItem = { id: string; label: string; price: number; blurb: string; thumb: string };
export const CLOTHES: ClothesItem[] = [
  { id: "island_shirt", label: "Island shirt", price: 60, blurb: "A loose island print over your shorts.", thumb: "/art/flat/shop/clothes/island_shirt.webp" },
  { id: "surf_set", label: "Surf set", price: 100, blurb: "Top and board shorts, ready for the beach.", thumb: "/art/flat/shop/clothes/surf_set.webp" },
];
export const clothesKey = (id: string) => `clothes:${id}`;

/**
 * Skin tones and hair colours are drawn layers (character designer, QC pass 5d5d04e on lessons-depth):
 * <base>/creator/<skin>/build_<build>.webp and <base>/creator/<skin>/<hairColour>/hair_NN_<style>.webp.
 * Ids match the folder names in layers.json. `show` is the swatch dot, sampled from the art.
 */
export type Swatch = { id: string; label: string; show: string };
export const SKIN_TONES: Swatch[] = [
  { id: "porcelain", label: "Porcelain", show: "#f4d5bf" },
  { id: "fair", label: "Fair", show: "#fcd4af" },
  { id: "light", label: "Light", show: "#f6b87f" },
  { id: "golden", label: "Golden", show: "#fe9b4d" },
  { id: "warm", label: "Warm", show: "#dea678" },
  { id: "tan", label: "Tan", show: "#d6844a" },
  { id: "brown", label: "Brown", show: "#a05c36" },
  { id: "deep", label: "Deep", show: "#693e2b" },
  { id: "ebony", label: "Ebony", show: "#513221" },
];
export const HAIR_COLORS: Swatch[] = [
  { id: "black", label: "Black", show: "#292425" },
  { id: "dark_brown", label: "Dark brown", show: "#502a20" },
  { id: "brown", label: "Brown", show: "#89522b" },
  { id: "auburn", label: "Auburn", show: "#a23c1d" },
  { id: "ginger", label: "Ginger", show: "#c76228" },
  { id: "blonde", label: "Blonde", show: "#e2b35e" },
  { id: "platinum", label: "Platinum", show: "#e1d7c1" },
  { id: "silver", label: "Silver", show: "#a5a5ab" },
  { id: "pink", label: "Pink", show: "#e46dad" },
  { id: "blue", label: "Blue", show: "#5988dd" },
  { id: "mint", label: "Mint", show: "#3cc192" },
];
/** "Warm", a natural tan (critique 2026-12-12, #6: "Golden" read as orange for a first look). */
export const DEFAULT_SKIN = "warm";
export const DEFAULT_HAIR_COLOR = "dark_brown";
/** Ids saved by the old in-browser recolour, mapped onto the drawn sets. */
const LEGACY: Record<string, string> = { grey: "silver", "as-drawn": "golden" };
/** The swatch for a saved id; unknown or old ids ("as-drawn") fall back to the default. */
export function swatch(list: Swatch[], id?: string): Swatch {
  const want = id ? (LEGACY[id] ?? id) : undefined;
  const def = list === SKIN_TONES ? DEFAULT_SKIN : DEFAULT_HAIR_COLOR;
  return list.find((s) => s.id === want) ?? list.find((s) => s.id === def) ?? list[0];
}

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

/** The player's own look, or the default for their gender. */
export const lookOf = (profile: { look?: PlayerLook; gender: string | null }): PlayerLook =>
  profile.look ?? DEFAULT_LOOK[profile.gender === "male" ? "male" : "female"];

/** Where the drawn figure sits in its 596×1440 canvas: feet this far above the bottom edge (share of the height). */
export const FIGURE_FEET = 0.045;

export const DEFAULT_LOOK: Record<PlayerBase, PlayerLook> = {
  female: { base: "female", build: "athletic", hair: "low_ponytail" },
  male: { base: "male", build: "athletic", hair: "textured_short" },
};

const num = (list: Option[], id: string) => String(list.findIndex((o) => o.id === id) + 1).padStart(2, "0");

/**
 * The drawn layers for a look, bottom first (owner 2026-12-12):
 * back hair → body → clothes → head + neck → brows → front hair.
 * Layered heads (designer creator-heads 8ecd30b): one head per skin tone, brows per hair colour,
 * and each hairstyle as a back and a front layer per hair colour (hair no longer depends on skin).
 * Hair, build, skin and colour ids are the same as before the heads, so old saves need no mapping;
 * unknown ids fall back to the defaults.
 */
export type LookLayers = { hairBack: string | null; body: string; clothes: string[]; head: string | null; brows: string | null; hairFront: string };
export function lookLayers(look: PlayerLook): LookLayers {
  const opts = PLAYER_OPTIONS[look.base];
  const def = DEFAULT_LOOK[look.base];
  const build = opts.builds.some((o) => o.id === look.build) ? look.build : def.build;
  const hair = opts.hair.some((o) => o.id === look.hair) ? look.hair : def.hair;
  const skin = swatch(SKIN_TONES, look.skin).id;
  const colour = swatch(HAIR_COLORS, look.hairColor).id;
  const root = `/art/flat/player/${look.base}/creator`;
  const dir = `${root}/${skin}`;
  let body: string;
  let clothes: string[];
  if (OUTFITS_READY) {
    // Clothes shop: the swim base, then one layer per worn slot.
    body = `${dir}/base_${build}.webp`;
    clothes = outfitLayers(look, build);
  } else {
    // Old shop: the build already wears a tee and shorts; one optional clothes layer on top.
    const outfit = CLOTHES.some((c) => c.id === look.outfit) ? look.outfit : null;
    body = `${dir}/build_${build}.webp`;
    clothes = outfit ? [`${root}/clothes/${outfit}_${build}.webp`] : [];
  }
  const style = `${root}/hair/${colour}/hair_${num(opts.hair, hair)}_${hair}`;
  return { hairBack: `${style}_back.webp`, body, clothes, head: `${dir}/${OUTFITS_READY ? "head" : "head_tee"}.webp`, brows: `${root}/brows/${colour}.webp`, hairFront: `${style}_front.webp` };
}

/** Every layer path to draw, bottom first. */
export function layerList(l: LookLayers): string[] {
  return [l.hairBack, l.body, ...l.clothes, l.head, l.brows, l.hairFront].filter((x): x is string => !!x);
}
