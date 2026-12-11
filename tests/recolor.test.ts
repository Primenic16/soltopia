import { test } from "node:test";
import assert from "node:assert/strict";
import { recolorPixels } from "../src/lib/recolor.ts";

test("recolour: skin moves to the chosen tone, clothes and small dark shapes stay", () => {
  // 1 skin px, 1 white shirt px, 1 lone dark px (a pupil), then a 56-px dark block on the next row, apart from it (hair).
  const w = 64, h = 2, px = new Uint8ClampedArray(w * h * 4);
  const put = (i: number, r: number, g: number, b: number) => px.set([r, g, b, 255], i * 4);
  put(0, 240, 144, 64); put(1, 240, 240, 240); put(3, 60, 28, 20);
  for (let i = w + 8; i < w + 64; i++) put(i, 90, 45, 30);
  recolorPixels(px, w, h, [110, 68, 44], [226, 184, 96], 40);
  assert.ok(px[0] < 200, "skin darkened");
  assert.deepEqual([...px.slice(4, 7)], [240, 240, 240]);
  assert.deepEqual([...px.slice(12, 15)], [60, 28, 20]);
  assert.ok(px[(w + 8) * 4] > 150, "hair lightened to blonde");
});
