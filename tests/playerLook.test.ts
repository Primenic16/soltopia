import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { HAIR_COLORS, PLAYER_OPTIONS, SKIN_TONES, layerList, lookLayers, swatch, type PlayerBase } from "../src/content/playerLook.ts";
import { OUTFITS_READY } from "../src/content/outfits.ts";

test("every look points at drawn layers that exist", () => {
  let n = 0;
  for (const base of ["female", "male"] as PlayerBase[]) {
    const o = PLAYER_OPTIONS[base];
    for (const skin of SKIN_TONES)
      for (const hairColor of HAIR_COLORS)
        for (const b of o.builds)
          for (const h of o.hair) {
            const l = lookLayers({ base, build: b.id, hair: h.id, skin: skin.id, hairColor: hairColor.id });
            for (const f of layerList(l)) assert.ok(existsSync(`public${f}`), f);
            n++;
          }
  }
  assert.equal(n, 2 * 9 * 11 * 4 * 10);
});

test("old saved colour ids fall back to the drawn defaults", () => {
  assert.equal(swatch(SKIN_TONES, "as-drawn").id, "golden");
  assert.equal(swatch(SKIN_TONES, undefined).id, "warm");
  assert.equal(swatch(SKIN_TONES, "nope").id, "warm");
  assert.equal(swatch(HAIR_COLORS, "as-drawn").id, "dark_brown");
  assert.equal(swatch(HAIR_COLORS, "grey").id, "silver");
  const l = lookLayers({ base: "female", build: "athletic", hair: "box_braids", skin: "as-drawn" });
  assert.equal(l.hairFront, "/art/flat/player/female/creator/hair/dark_brown/hair_05_box_braids_front.webp");
  assert.equal(l.head, "/art/flat/player/female/creator/golden/head.webp");
  assert.equal(l.brows, "/art/flat/player/female/creator/brows/dark_brown.webp");
});

test("old shop: an owned outfit adds its layer between build and hair, for the look's own build", { skip: OUTFITS_READY && "the clothes shop replaced the two old items" }, async () => {
  const { lookLayers, CLOTHES, clothesKey } = await import("../src/content/playerLook.ts");
  const { existsSync } = await import("node:fs");
  const plain = lookLayers({ base: "male", build: "broad", hair: "buzz" });
  assert.deepEqual(plain.clothes, []);
  const dressed = lookLayers({ base: "male", build: "broad", hair: "buzz", outfit: "surf_set" });
  assert.deepEqual(dressed.clothes, ["/art/flat/player/male/creator/clothes/surf_set_broad.webp"]);
  assert.deepEqual(lookLayers({ base: "female", build: "slim", hair: "pixie", outfit: "hoodie" }).clothes, [], "unknown outfits fall back to tee and shorts");
  // Every item has a layer for every base and build, and a shop thumbnail.
  for (const base of ["female", "male"] as const)
    for (const build of (base === "female" ? ["slim", "athletic", "curvy", "plus"] : ["slim", "athletic", "broad", "plus"]))
      for (const c of CLOTHES) assert.ok(existsSync("public" + lookLayers({ base, build, hair: "x", outfit: c.id }).clothes[0]), `${base} ${build} ${c.id}`);
  for (const c of CLOTHES) assert.ok(existsSync("public" + c.thumb), c.thumb);
  assert.equal(clothesKey("surf_set"), "clothes:surf_set");
});

test("layer order is ready for the new heads: back hair, body, clothes, head, brows, front hair", () => {
  const l = lookLayers({ base: "female", build: "curvy", hair: "pixie" });
  const all = layerList(l);
  assert.deepEqual(all, [l.hairBack, l.body, ...l.clothes, l.head, l.brows, l.hairFront]);
  assert.ok(l.clothes.length > 0, "the starter outfit is worn");
  assert.deepEqual(layerList({ hairBack: "B", body: "D", clothes: ["c1", "c2"], head: "H", brows: "W", hairFront: "F" }), ["B", "D", "c1", "c2", "H", "W", "F"]);
});

test("every world scene has a player spot inside the frame, and the player look falls back by gender", async () => {
  const { STAGES, playerSpot } = await import("../src/content/stages.ts");
  const { lookOf, DEFAULT_LOOK } = await import("../src/content/playerLook.ts");
  for (const [id, s] of Object.entries(STAGES)) {
    const p = playerSpot(s);
    assert.ok(p.right >= -0.1 && p.right < 0.5 && p.rightPhone >= -0.1 && p.rightPhone < 0.5, id);
    assert.ok(p.scale > 0.5 && p.scale <= 1.1, id);
    // Head stays inside the scene on both layouts.
    for (const h of [s.height, s.heightPhone]) assert.ok(s.floor + p.lift + h * p.scale < 1, id);
  }
  assert.deepEqual(lookOf({ gender: "male" }), DEFAULT_LOOK.male);
  assert.deepEqual(lookOf({ gender: null }), DEFAULT_LOOK.female);
  const mine = { base: "male" as const, build: "broad", hair: "buzz" };
  assert.equal(lookOf({ look: mine, gender: "female" }), mine);
});
