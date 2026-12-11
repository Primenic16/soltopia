// Recolours the QC-passed player layers in the browser, so skin tone and hair colour need no new art.
// Skin: the art's warm-orange skin (hue ~25°) is moved to the chosen tone, keeping its shading.
// Hair: dark brown areas that form one big connected shape (the hair) are moved to the chosen colour;
// small dark shapes (pupils, brows, mouth line) are left alone, so eyes stay as drawn.

export type Rgb = [number, number, number];

function toHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (d < 1e-6) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function fromHsl(h: number, s: number, l: number): Rgb {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

/** The art's own skin and hair, used as the reference for shading. */
const BASE_SKIN_L = toHsl(240, 144, 64)[2];
const BASE_HAIR_L = 0.2;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

const isSkin = (h: number, s: number, l: number) =>
  (h >= 15 && h <= 42 && s >= 0.4 && l >= 0.36 && l <= 0.78) ||
  // the deep shadow under the chin (warm and saturated, darker than skin, lighter than hair outlines)
  (h >= 15.5 && h <= 30 && s >= 0.55 && l >= 0.27 && l < 0.36);
const isHairish = (h: number, s: number, l: number) => l < 0.5 && (h <= 40 || h >= 340 || s < 0.2);

/** Recolours RGBA pixels in place. `skin`/`hair` null = leave as drawn. */
export function recolorPixels(px: Uint8ClampedArray, width: number, height: number, skin: Rgb | null, hair: Rgb | null, minHair = 2500) {
  const n = width * height;
  const [sh, ss, sl] = skin ? toHsl(...skin) : [0, 0, 0];
  let hairMask: Uint8Array | null = null;
  if (hair) {
    const cand = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const o = i * 4;
      if (px[o + 3] < 40) continue;
      const [h, s, l] = toHsl(px[o], px[o + 1], px[o + 2]);
      if (isHairish(h, s, l) && !isSkin(h, s, l)) cand[i] = 1;
    }
    // Keep only big connected shapes (the hair), not pupils, brows or the mouth line.
    hairMask = new Uint8Array(n);
    const seen = new Uint8Array(n);
    const stack = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      if (!cand[i] || seen[i]) continue;
      let top = 0, size = 0;
      const comp: number[] = [];
      stack[top++] = i; seen[i] = 1;
      while (top) {
        const p = stack[--top]; comp.push(p); size++;
        const x = p % width, y = (p / width) | 0;
        if (x > 0 && cand[p - 1] && !seen[p - 1]) { seen[p - 1] = 1; stack[top++] = p - 1; }
        if (x < width - 1 && cand[p + 1] && !seen[p + 1]) { seen[p + 1] = 1; stack[top++] = p + 1; }
        if (y > 0 && cand[p - width] && !seen[p - width]) { seen[p - width] = 1; stack[top++] = p - width; }
        if (y < height - 1 && cand[p + width] && !seen[p + width]) { seen[p + width] = 1; stack[top++] = p + width; }
      }
      if (size >= minHair) for (const p of comp) hairMask[p] = 1;
    }
  }
  const [hh, hs, hl] = hair ? toHsl(...hair) : [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    if (px[o + 3] < 8) continue;
    const [h, s, l] = toHsl(px[o], px[o + 1], px[o + 2]);
    let out: Rgb | null = null;
    if (hairMask && hairMask[i]) out = fromHsl(hh, hs, clamp(hl * (l / BASE_HAIR_L), 0.03, 0.92));
    else if (skin && isSkin(h, s, l)) out = fromHsl(sh, clamp(ss * (s / 0.85), 0, 1), clamp(sl * (l / BASE_SKIN_L), 0.04, 0.95));
    if (out) { px[o] = out[0]; px[o + 1] = out[1]; px[o + 2] = out[2]; }
  }
}
