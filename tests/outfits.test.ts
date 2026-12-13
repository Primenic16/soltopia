// The clothes shop catalogue, wearing rules and the migration of the two old items.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { ALL_OUTFITS, CLOTHES_ORDER, HIDDEN_GARMENTS, LEGACY_CLOTHES, OUTFITS, OUTFITS_READY, defaultWear, itemsFor, migrateLegacyClothes, outfitItem, outfitKey, outfitLayers, ownsItem, putOn, takeOff, wearOf } from "../src/content/outfits.ts";
import { PLAYER_OPTIONS, type PlayerLook } from "../src/content/playerLook.ts";
import { emptyTopia } from "../src/lib/topia.ts";

const look = (extra: Partial<PlayerLook> = {}): PlayerLook => ({ base: "female", build: "athletic", hair: "pixie", ...extra });

test("catalogue: 71 items, known slots, unique ids, prices in $TOPIA, defaults exist for both bases", () => {
  assert.equal(ALL_OUTFITS.length, 71);
  // Hidden garments (not passed by image QC) are left out of everything the game uses.
  assert.equal(OUTFITS.length, ALL_OUTFITS.filter((i) => !HIDDEN_GARMENTS.has(i.garment)).length);
  assert.ok(OUTFITS.every((i) => !HIDDEN_GARMENTS.has(i.garment)));
  assert.ok(!outfitItem("tank_top__white") || !HIDDEN_GARMENTS.has("tank_top"));
  assert.equal(new Set(OUTFITS.map((i) => i.id)).size, OUTFITS.length);
  for (const i of OUTFITS) {
    assert.ok(CLOTHES_ORDER.includes(i.slot), i.id);
    assert.ok(i.price > 0 && Number.isInteger(i.price), i.id);
    assert.ok(i.bases.length > 0, i.id);
  }
  for (const base of ["female", "male"] as const) assert.deepEqual(defaultWear(base), { top: "tee__white", bottom: "denim_shorts__light_wash", shoes: "sneakers__white" });
  assert.ok(itemsFor("male").every((i) => i.bases.includes("male")));
  assert.ok(!itemsFor("male").some((i) => i.slot === "dress"));
});

test("wearing: one per slot, a dress replaces top and bottom, bad or wrong-base items fall back", () => {
  assert.deepEqual(wearOf(look()), defaultWear("female")); // nothing saved: the default outfit
  const dress = outfitItem("maxi_dress__terracotta")!;
  const w = putOn(defaultWear("female"), dress);
  assert.deepEqual(w, { shoes: "sneakers__white", dress: "maxi_dress__terracotta" });
  assert.deepEqual(putOn(w, outfitItem("tee__mint")!), { shoes: "sneakers__white", top: "tee__mint" });
  assert.deepEqual(wearOf(look({ wear: { dress: dress.id, top: "tee__mint" } })), { dress: dress.id }); // never both
  assert.deepEqual(wearOf(look({ base: "male", wear: { top: "knot_shirt__white", shoes: "nope" } })), { top: "tee__white", shoes: "sneakers__white" });
  assert.deepEqual(takeOff({ top: "tee__white", swim: "bikini__coral" }, "top"), { swim: "bikini__coral" });
  // Draw order: swim, shoes, bottom, dress, top.
  const layers = outfitLayers(look({ wear: { top: "tee__mint", swim: "bikini__coral", shoes: "sandals__gold", bottom: "jeans__black" } }), "curvy");
  assert.deepEqual(layers.map((p) => p.split("/").pop()), ["bikini__coral_curvy.webp", "sandals__gold_curvy.webp", "jeans__black_curvy.webp", "tee__mint_curvy.webp"]);
});

test("owning: the default outfit is free, everything else is bought", () => {
  assert.ok(ownsItem([], "male", "tee__white"));
  assert.ok(!ownsItem([], "male", "tee__mint"));
  assert.ok(ownsItem([outfitKey("tee__mint")], "male", "tee__mint"));
});

test("old island shirt and surf set become their closest new items, still owned and worn", () => {
  for (const m of Object.values(LEGACY_CLOTHES)) for (const ids of Object.values(m.wear)) for (const id of ids) assert.ok(outfitItem(id), id);
  const t = { ...emptyTopia(), balance: 40, owned: ["clothes:island_shirt", "clothes:surf_set", "freeze"] };
  const r = migrateLegacyClothes(t, look({ outfit: "surf_set" }));
  assert.equal(r.refunded, 0);
  assert.equal(r.topia.balance, 40);
  assert.deepEqual(r.topia.owned.sort(), ["clothes:leggings__waves_lagoon", "clothes:tee__waves_lagoon", "clothes:tropical_shirt__hibiscus_solana", "freeze"]);
  assert.equal(r.look!.outfit, undefined);
  assert.deepEqual(r.look!.wear, { top: "tee__waves_lagoon", bottom: "leggings__waves_lagoon", shoes: "sneakers__white" });
  // A male save gets the boardshorts; running it again changes nothing.
  const m = migrateLegacyClothes({ ...emptyTopia(), owned: ["clothes:surf_set"] }, look({ base: "male", build: "broad", hair: "buzz" }));
  assert.ok(m.topia.owned.includes("clothes:boardshorts__hibiscus_solana"));
  const again = migrateLegacyClothes(m.topia, m.look);
  assert.equal(again.topia, m.topia);
});

test("an old item with no match is refunded at the price paid", () => {
  const saved = LEGACY_CLOTHES.island_shirt;
  LEGACY_CLOTHES.island_shirt = { paid: 60, wear: { female: ["gone_item"], male: [] } };
  try {
    const r = migrateLegacyClothes({ ...emptyTopia(), balance: 5, owned: ["clothes:island_shirt"] }, look({ outfit: "island_shirt" }));
    assert.equal(r.refunded, 60);
    assert.equal(r.topia.balance, 65);
    assert.deepEqual(r.topia.owned, []);
    assert.deepEqual(r.look!.wear, defaultWear("female"));
  } finally {
    LEGACY_CLOTHES.island_shirt = saved;
  }
});

test("when the shop is switched on, every item has its art for every build", { skip: !OUTFITS_READY && "waiting for image QC; the art isn't merged yet" }, () => {
  for (const i of OUTFITS) {
    assert.ok(existsSync("art/archive/creator_2026-12-13/public" + i.thumb), i.thumb);
    for (const base of i.bases) for (const b of PLAYER_OPTIONS[base].builds) assert.ok(existsSync(`art/archive/creator_2026-12-13/public/art/flat/player/${base}/creator/clothes/${i.id}_${b.id}.webp`), `${i.id} ${base} ${b.id}`);
  }
});
