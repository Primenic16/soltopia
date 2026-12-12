"""Clothes layers for the player creator, pixel-aligned to every build.

Each item is a flat fabric (drawn in ChatGPT, art/source/clothes/fabrics_*.png, upscaled 4x) printed
into the build's own garment shape: the pale tee and/or the denim shorts of the 4K build master.
The garment's drawn folds are kept as shading (its lightness over its median), so the layer sits
on the body exactly and keeps the cast's look. Items that change the silhouette (a hoodie with
long sleeves) cannot be made this way and need drawing per build.

Writes:
  art/characters_2d/player/hd/creator/<base>/clothes/<item>_<build>.png   4K master (1696x4096 canvas)
  public/art/flat/player/<base>/creator/clothes/<item>_<build>.webp      game layer (596x1440)
  public/art/flat/shop/clothes/<item>.webp                               512x512 shop thumbnail
Usage: python3 tools/make_clothes.py
"""
from pathlib import Path
import sys

import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, str(Path(__file__).parent))
import cut_player as cp  # noqa: E402

REPO = Path(__file__).resolve().parent.parent
HD = REPO / "art" / "characters_2d" / "player" / "hd" / "creator"
WEB = REPO / "public" / "art" / "flat" / "player"
FABRICS = REPO / "art" / "source" / "clothes" / "fabrics_x4.png"  # 3 square swatches side by side
WEB_H = 1440
BUILDS = {"female": ["slim", "athletic", "curvy", "plus"], "male": ["slim", "athletic", "broad", "plus"]}
# item: {garment: swatch index}
ITEMS = {
    "island_shirt": {"tee": 0},
    "surf_set": {"tee": 1, "shorts": 2},
}
THUMB_BUILD = {"male": "athletic"}


def swatches():
    f = Image.open(FABRICS).convert("RGB")
    w = f.width // 3
    # a few px in from each seam: the generator blends neighbouring swatches at the joins
    return [f.crop((i * w + 24, 24, (i + 1) * w - 24, f.height - 24)) for i in range(3)]


def fill_holes(m):
    lab, comps = cp.components(~m)
    out = m.copy()
    H, W = m.shape
    for p in comps:
        if p[:, 0].min() > 0 and p[:, 1].min() > 0 and p[:, 0].max() < H - 1 and p[:, 1].max() < W - 1 \
                and len(p) < 40000:
            out[p[:, 0], p[:, 1]] = True
    return out


def biggest(m, keep=1):
    lab, comps = cp.components(m)
    comps = sorted(comps, key=len, reverse=True)[:keep]
    out = np.zeros_like(m)
    for p in comps:
        out[p[:, 0], p[:, 1]] = True
    return out


def garments(rgba):
    a = rgba.astype(int)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    shorts = biggest((b - r > 40) & (al > 0))
    shorts = fill_holes(shorts)  # the button and its thread hole
    ys = np.nonzero(shorts.any(1))[0]
    s_top, s_bot = ys.min(), ys.max()
    pale = (r > 225) & (g > 190) & (b > 180) & (r - b < 70) & (al > 0)
    pale[s_bot:] = False  # the shoes
    tee = fill_holes(biggest(pale))
    return {"tee": tee, "shorts": shorts}


def soft(m, px=1.2):
    return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(px))) / 255.0


def print_fabric(rgba, mask, fabric):
    """Fabric scaled to cover the garment's box, shaded by the garment's own folds."""
    ys, xs = np.nonzero(mask)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    side = max(y1 - y0, x1 - x0)
    fab = np.asarray(fabric.resize((side, side), Image.LANCZOS)).astype(float)
    out = np.zeros(rgba.shape, float)
    cy, cx = (y0 + y1) // 2, (x0 + x1) // 2
    ty, tx = cy - side // 2, cx - side // 2
    out[ty:ty + side, tx:tx + side, :3] = fab
    lum = rgba[..., :3].astype(float) @ np.array([0.3, 0.59, 0.11])
    med = np.median(lum[mask])
    shade = np.clip(lum / med, 0.72, 1.06)
    shade = np.where(mask, shade, 1.0)
    out[..., :3] *= shade[..., None]
    a = soft(mask) * (rgba[..., 3] / 255.0)
    out[..., 3] = np.where(mask | (a > 0.02), a, 0) * 255
    return out


def thumb(rgba, gm, parts, sw, item):
    """Shop thumbnail: a flat lay of the item's pieces (top above shorts, a gap between), no body."""
    pieces = []
    for garment in ("tee", "shorts"):
        if garment in parts:
            p = Image.fromarray(print_fabric(rgba, gm[garment], sw[parts[garment]]).round().clip(0, 255).astype(np.uint8), "RGBA")
            pieces.append(p.crop(p.getbbox()))
    gap = 60 if len(pieces) > 1 else 0
    w = max(p.width for p in pieces)
    h = sum(p.height for p in pieces) + gap
    s = int(max(w, h) * 1.1)
    t = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    y = (s - h) // 2
    for p in pieces:
        t.alpha_composite(p, ((s - p.width) // 2, y))
        y += p.height + gap
    t.resize((512, 512), Image.LANCZOS).save(
        REPO / "public" / "art" / "flat" / "shop" / "clothes" / f"{item}.webp", lossless=True)


def main():
    sw = swatches()
    (REPO / "public" / "art" / "flat" / "shop" / "clothes").mkdir(parents=True, exist_ok=True)
    for base, builds in BUILDS.items():
        (HD / base / "clothes").mkdir(parents=True, exist_ok=True)
        (WEB / base / "creator" / "clothes").mkdir(parents=True, exist_ok=True)
        for build in builds:
            rgba = np.asarray(Image.open(HD / base / f"build_{build}.png").convert("RGBA"))
            gm = garments(rgba)
            for item, parts in ITEMS.items():
                layer = np.zeros(rgba.shape, float)
                for garment, idx in parts.items():
                    p = print_fabric(rgba, gm[garment], sw[idx])
                    a = p[..., 3:4] / 255.0
                    layer[..., :3] = layer[..., :3] * (1 - a) + p[..., :3] * a
                    layer[..., 3] = np.maximum(layer[..., 3], p[..., 3])
                img = Image.fromarray(layer.round().clip(0, 255).astype(np.uint8), "RGBA")
                img.save(HD / base / "clothes" / f"{item}_{build}.png")
                w = round(img.width * WEB_H / img.height)
                img.resize((w, WEB_H), Image.LANCZOS).save(
                    WEB / base / "creator" / "clothes" / f"{item}_{build}.webp", lossless=True)
                if base == "male" and build == THUMB_BUILD[base]:
                    thumb(rgba, gm, parts, sw, item)
                print(base, build, item)


if __name__ == "__main__":
    main()
