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

/** Shadow pixels next to skin that belong to it (chin and neck shading): warm, not too dark, not hair. */
const isSkinShadow = (h: number, s: number, l: number) => (h <= 45 || h >= 345) && s >= 0.25 && l >= 0.22 && l < 0.62;

/** Big connected dark-brown shapes: the hair (pupils, brows and the mouth line are small and stay out). */
function hairMaskOf(px: Uint8ClampedArray, width: number, height: number, minHair: number, skinCore: Uint8Array): Uint8Array {
  const n = width * height;
  const cand = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    if (px[o + 3] < 40 || skinCore[i]) continue;
    const [h, s, l] = toHsl(px[o], px[o + 1], px[o + 2]);
    if (isHairish(h, s, l)) cand[i] = 1;
  }
  const mask = new Uint8Array(n);
  const seen = new Uint8Array(n);
  const stack = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    if (!cand[i] || seen[i]) continue;
    let top = 0;
    const comp: number[] = [];
    stack[top++] = i; seen[i] = 1;
    while (top) {
      const p = stack[--top]; comp.push(p);
      const x = p % width, y = (p / width) | 0;
      if (x > 0 && cand[p - 1] && !seen[p - 1]) { seen[p - 1] = 1; stack[top++] = p - 1; }
      if (x < width - 1 && cand[p + 1] && !seen[p + 1]) { seen[p + 1] = 1; stack[top++] = p + 1; }
      if (y > 0 && cand[p - width] && !seen[p - width]) { seen[p - width] = 1; stack[top++] = p - width; }
      if (y < height - 1 && cand[p + width] && !seen[p + width]) { seen[p + width] = 1; stack[top++] = p + width; }
    }
    if (comp.length >= minHair) for (const p of comp) mask[p] = 1;
  }
  return mask;
}

/**
 * Recolours RGBA pixels in place. `skin`/`hair` null = leave as drawn.
 */
export function recolorPixels(px: Uint8ClampedArray, width: number, height: number, skin: Rgb | null, hair: Rgb | null, minHair = 2500) {
  const n = width * height;
  const hsl = new Float32Array(n * 3);
  const skinCore = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    if (px[o + 3] < 8) continue;
    const [h, s, l] = toHsl(px[o], px[o + 1], px[o + 2]);
    hsl[i * 3] = h; hsl[i * 3 + 1] = s; hsl[i * 3 + 2] = l;
    if (isSkin(h, s, l)) skinCore[i] = 1;
  }
  const hairMask = hair || skin ? hairMaskOf(px, width, height, minHair, skinCore) : null;
  // Skin: grow from the clear skin into its own shading, so the whole chin/neck band maps as one tone.
  let skinMask: Uint8Array | null = null;
  if (skin) {
    let sm: Uint8Array = skinCore.slice();
    for (let pass = 0; pass < 14; pass++) {
      let grew = 0;
      const next: Uint8Array = sm.slice();
      for (let i = 0; i < n; i++) {
        if (sm[i] || px[i * 4 + 3] < 40 || (hairMask && hairMask[i])) continue;
        const x = i % width;
        const touches = (x > 0 && sm[i - 1]) || (x < width - 1 && sm[i + 1]) || (i >= width && sm[i - width]) || (i + width < n && sm[i + width]);
        if (touches && isSkinShadow(hsl[i * 3], hsl[i * 3 + 1], hsl[i * 3 + 2])) { next[i] = 1; grew++; }
      }
      sm = next;
      if (!grew) break;
    }
    skinMask = sm;
  }
  const [sh, ss, sl] = skin ? toHsl(...skin) : [0, 0, 0];
  const [hh, hs, hl] = hair ? toHsl(...hair) : [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    if (px[o + 3] < 8) continue;
    const l = hsl[i * 3 + 2];
    let out: Rgb | null = null;
    if (hair && hairMask && hairMask[i]) out = fromHsl(hh, hs, clamp(hl * (l / BASE_HAIR_L), 0.03, 0.92));
    // One rule for all skin, shadows included: the chosen tone, darkened by how dark the art is there.
    else if (skinMask && skinMask[i]) out = fromHsl(sh, ss, clamp(sl * (l / BASE_SKIN_L), 0.04, 0.95));
    if (out) { px[o] = out[0]; px[o + 1] = out[1]; px[o + 2] = out[2]; }
  }
}
