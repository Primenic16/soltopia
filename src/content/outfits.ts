// The island clothes shop (character designer, redesign e2b6202): 71 items in 5 slots, bought with
// $TOPIA and worn one per slot. Catalogue: src/content/outfits.json (clothes art archived in art/archive/creator_2026-12-13).
//
// On since image QC passed the clothes on creator-heads 9f714cb (2026-12-13). Garments in HIDDEN_GARMENTS
// didn't pass yet: their art isn't merged, and they're left out of the shop, the creator and what can be worn.
import manifest from "./outfits.json" with { type: "json" };
import type { PlayerBase, PlayerLook } from "./playerLook.ts";
import type { TopiaState } from "../lib/topia.ts";

export const OUTFITS_READY = true;

/** Waiting on a redraw of the strap flaps (QC 2026-12-13). Remove one here when its art passes and is merged. */
export const HIDDEN_GARMENTS = new Set(["tank_top", "gym_top"]);

export type Slot = "swim" | "shoes" | "bottom" | "dress" | "top";
/** Shop order for the slot tabs. */
export const SLOTS: { id: Slot; label: string }[] = [
  { id: "top", label: "Tops" },
  { id: "bottom", label: "Bottoms" },
  { id: "dress", label: "Dresses" },
  { id: "swim", label: "Swim" },
  { id: "shoes", label: "Shoes" },
];
/** Clothes draw order, bottom first (designer: swim → shoes → bottom → dress → top). */
export const CLOTHES_ORDER: Slot[] = ["swim", "shoes", "bottom", "dress", "top"];

export type OutfitItem = { id: string; garment: string; slot: Slot; name: string; printed: boolean; price: number; thumb: string; bases: PlayerBase[] };
/** What's worn: one item id per slot. A missing slot shows the swim base there. */
export type Wear = Partial<Record<Slot, string>>;

type Manifest = { items: OutfitItem[]; default: Record<PlayerBase, string[]> };
const M = manifest as unknown as Manifest;
/** Every item in the catalogue file, including ones not on sale yet. */
export const ALL_OUTFITS: OutfitItem[] = M.items;
/** What the game uses: the catalogue minus hidden garments. */
export const OUTFITS: OutfitItem[] = ALL_OUTFITS.filter((i) => !HIDDEN_GARMENTS.has(i.garment));
const BY_ID = new Map(OUTFITS.map((i) => [i.id, i]));
export const outfitItem = (id: string | undefined) => (id ? BY_ID.get(id) : undefined);

/** Owned id in the $TOPIA ledger. Same prefix as the old items, so one ledger holds both. */
export const outfitKey = (id: string) => `clothes:${id}`;

/** The starting outfit (tee, denim shorts, sneakers). Everyone owns it for free. */
export function defaultWear(base: PlayerBase): Wear {
  const w: Wear = {};
  for (const id of M.default[base] ?? []) {
    const it = BY_ID.get(id);
    if (it) w[it.slot] = id;
  }
  return w;
}
export const isDefaultItem = (base: PlayerBase, id: string) => (M.default[base] ?? []).includes(id);
export const itemsFor = (base: PlayerBase) => OUTFITS.filter((i) => i.bases.includes(base));
export const ownsItem = (owned: string[], base: PlayerBase, id: string) => isDefaultItem(base, id) || owned.includes(outfitKey(id));

/**
 * What a look wears, cleaned up: items that don't exist or don't fit this base are dropped (the slot
 * falls back to the default item), and a dress never shows with a top or bottom.
 * No saved wear at all = the default outfit.
 */
export function wearOf(look: Pick<PlayerLook, "base" | "wear">): Wear {
  const def = defaultWear(look.base);
  if (!look.wear) return def;
  const out: Wear = {};
  for (const s of CLOTHES_ORDER) {
    const id = look.wear[s];
    if (id === undefined) continue;
    const it = BY_ID.get(id);
    if (it && it.slot === s && it.bases.includes(look.base)) out[s] = id;
    else if (def[s]) out[s] = def[s];
  }
  if (out.dress) {
    delete out.top;
    delete out.bottom;
  }
  return out;
}

/** Puts an item on. A dress takes off the top and bottom; a top or bottom takes off the dress. */
export function putOn(wear: Wear, item: OutfitItem): Wear {
  const w: Wear = { ...wear, [item.slot]: item.id };
  if (item.slot === "dress") {
    delete w.top;
    delete w.bottom;
  }
  if (item.slot === "top" || item.slot === "bottom") delete w.dress;
  return w;
}

/** Takes a slot off (the swim base shows there). */
export function takeOff(wear: Wear, slot: Slot): Wear {
  const w = { ...wear };
  delete w[slot];
  return w;
}

/** The clothes layers for a look, bottom first. */
export function outfitLayers(look: Pick<PlayerLook, "base" | "wear">, build: string): string[] {
  const w = wearOf(look);
  return CLOTHES_ORDER.flatMap((s) => (w[s] ? [`/art/flat/player/${look.base}/creator/clothes/${w[s]}_${build}.webp`] : []));
}

/**
 * The two items sold before the clothes shop (island_shirt, surf_set). Players paid $TOPIA for them,
 * so they get the closest new items instead, still owned (owner 2026-12-12): same print and colours.
 * Anything without a match is refunded at the price paid.
 */
export const LEGACY_CLOTHES: Record<string, { paid: number; wear: Record<PlayerBase, string[]> }> = {
  // Mint shirt with purple hibiscus → the tropical shirt in the same Solana hibiscus print.
  island_shirt: { paid: 60, wear: { female: ["tropical_shirt__hibiscus_solana"], male: ["tropical_shirt__hibiscus_solana"] } },
  // Purple and mint wave top and shorts → the waves tee plus a wave or Solana-print bottom.
  surf_set: { paid: 100, wear: { female: ["tee__waves_lagoon", "leggings__waves_lagoon"], male: ["tee__waves_lagoon", "boardshorts__hibiscus_solana"] } },
};

/**
 * Swaps old clothes in the ledger for their new matches, and dresses the look in them if the old item
 * was being worn. Runs once: the old keys are removed. Unmatched old items are refunded.
 */
export function migrateLegacyClothes(t: TopiaState, look: PlayerLook | undefined): { topia: TopiaState; look: PlayerLook | undefined; refunded: number } {
  const old = t.owned.filter((k) => k.startsWith("clothes:") && !BY_ID.has(k.slice(8)));
  if (!old.length && !(look?.outfit && !BY_ID.has(look.outfit))) return { topia: t, look, refunded: 0 };
  const base: PlayerBase = look?.base ?? "female";
  const owned = t.owned.filter((k) => !old.includes(k));
  let refunded = 0;
  for (const k of old) {
    const m = LEGACY_CLOTHES[k.slice(8)];
    const ids = (m?.wear[base] ?? []).filter((id) => BY_ID.has(id));
    if (!ids.length) {
      refunded += m?.paid ?? 0;
      continue;
    }
    for (const id of ids) if (!owned.includes(outfitKey(id))) owned.push(outfitKey(id));
  }
  let next = look;
  if (look?.outfit !== undefined) {
    const { outfit, ...rest } = look;
    let wear = wearOf(rest);
    const m = outfit ? LEGACY_CLOTHES[outfit] : undefined;
    for (const id of m?.wear[base] ?? []) {
      const it = BY_ID.get(id);
      if (it) wear = putOn(wear, it);
    }
    next = { ...rest, wear };
  }
  return { topia: { ...t, owned, balance: t.balance + refunded }, look: next, refunded };
}

/**
 * The dress-up creator is retired (owner 2026-12-13: "delete all. keep the 19 characters"; art archived in
 * art/archive/creator_2026-12-13). Every clothes item bought with $TOPIA is refunded at its price (or the
 * legacy price paid), and the clothes keys leave the ledger. Runs once: no clothes keys are left after.
 */
export function refundRetiredClothes(t: TopiaState): { topia: TopiaState; refunded: number } {
  const keys = t.owned.filter((k) => k.startsWith("clothes:"));
  if (!keys.length) return { topia: t, refunded: 0 };
  const refunded = keys.reduce((s, k) => s + (BY_ID.get(k.slice(8))?.price ?? LEGACY_CLOTHES[k.slice(8)]?.paid ?? 0), 0);
  return { topia: { ...t, balance: t.balance + refunded, owned: t.owned.filter((k) => !k.startsWith("clothes:")) }, refunded };
}
