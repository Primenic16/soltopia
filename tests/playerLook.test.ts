import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { HAIR_COLORS, PLAYER_OPTIONS, SKIN_TONES, lookLayers, swatch, type PlayerBase } from "../src/content/playerLook.ts";

test("every look points at drawn layers that exist", () => {
  let n = 0;
  for (const base of ["female", "male"] as PlayerBase[]) {
    const o = PLAYER_OPTIONS[base];
    for (const skin of SKIN_TONES)
      for (const hairColor of HAIR_COLORS)
        for (const b of o.builds)
          for (const h of o.hair) {
            const l = lookLayers({ base, build: b.id, hair: h.id, skin: skin.id, hairColor: hairColor.id });
            for (const f of [l.build, l.hair]) assert.ok(existsSync(`public${f}`), f);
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
  assert.equal(l.hair, "/art/flat/player/female/creator/golden/dark_brown/hair_05_box_braids.webp");
});
