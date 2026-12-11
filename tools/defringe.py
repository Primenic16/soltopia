"""Remove the white halo from cuts made off a white background (QC 2026-12-11).

For each semi-transparent pixel the stored colour is still the white-blended master colour, so
un-premultiply against white: c' = (c - (1 - a) * 255) / a. Pixels too faint to recover reliably
(a < 0.5) take the colour of the nearest solid pixel, then the alpha is choked slightly so no
pale rim survives. Usage: python3 tools/defringe.py <in.webp> [<out.webp>]  (default: in place)
"""
import sys
import numpy as np
from PIL import Image, ImageFilter


def defringe(im: Image.Image) -> Image.Image:
    a = np.asarray(im.convert("RGBA")).astype(np.float64)
    rgb, al = a[..., :3], a[..., 3] / 255.0
    out = rgb.copy()
    soft = (al > 0.02) & (al < 0.995)
    ah = al[soft][:, None]
    out[soft] = np.clip((rgb[soft] - (1 - ah) * 255.0) / ah, 0, 255)
    # Faint pixels: borrow the colour of the nearest solid pixel (grow solid colours outwards).
    solid = al >= 0.9
    fill = np.where(solid[..., None], out, 0)
    known = solid.copy()
    for _ in range(6):
        if known.all():
            break
        img = Image.fromarray(np.dstack([fill, known * 255]).astype(np.uint8))
        grown = np.asarray(img.filter(ImageFilter.MaxFilter(3))).astype(np.float64)
        # MaxFilter per channel isn't a colour copy, so use a weighted box blur of known colours instead.
        s = np.asarray(Image.fromarray(fill.astype(np.uint8)).filter(ImageFilter.BoxBlur(1))).astype(np.float64)
        w = np.asarray(Image.fromarray((known * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(1))).astype(np.float64) / 255.0
        new = (~known) & (w > 0.01)
        fill[new] = s[new] / w[new][:, None]
        known = known | new
        del grown
    faint = (al > 0) & (al < 0.5) & known
    out[faint] = fill[faint]
    # Choke: fade the outermost rim a little harder.
    al2 = np.clip((al - 0.12) / 0.88, 0, 1)
    return Image.fromarray(np.dstack([out, al2 * 255]).round().astype(np.uint8))


def white_rim_share(im: Image.Image) -> float:
    a = np.asarray(im.convert("RGBA")).astype(int)
    al = a[..., 3]
    near = np.asarray(Image.fromarray((al < 10).astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5))) > 0
    edge = near & (al >= 10)
    if not edge.any():
        return 0.0
    # Judge what a viewer sees: composite on the brand purple.
    bg = np.array([0x5C, 0x2E, 0xBE])
    comp = a[..., :3] * (al[..., None] / 255) + bg * (1 - al[..., None] / 255)
    return float((comp[edge].min(1) > 225).mean())


if __name__ == "__main__":
    src = sys.argv[1]
    dst = sys.argv[2] if len(sys.argv) > 2 else src
    im = Image.open(src)
    before = white_rim_share(im)
    fixed = defringe(im)
    fixed.save(dst, "WEBP", quality=92, method=6)
    print(f"{src}: near-white rim on purple {before:.1%} -> {white_rim_share(Image.open(dst)):.1%}")
