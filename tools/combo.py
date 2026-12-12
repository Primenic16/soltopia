"""Composite helper for check boards: back hair? -> body(trimmed) -> head -> brows -> hair."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
P = Path(__file__).resolve().parent.parent / "public/art/flat/player"
def figure(g, build, skin, style, hc, brows="black"):
    im = Image.new("RGBA", (596, 1440), (0, 0, 0, 0))
    c = P / g / "creator"
    if style:
        im.alpha_composite(Image.open(next((c / "hair" / hc).glob(f"hair_*_{style}_back.webp"))).convert("RGBA"))
    tb = c / skin / f"build_{build}_trim.webp"
    im.alpha_composite(Image.open(tb if tb.exists() else c / skin / f"build_{build}.webp").convert("RGBA"))
    im.alpha_composite(Image.open(c / skin / "head.webp").convert("RGBA"))
    im.alpha_composite(Image.open(c / "brows" / f"{brows}.webp").convert("RGBA"))
    if style:
        f = next((c / "hair" / hc).glob(f"hair_*_{style}_front.webp"))
        im.alpha_composite(Image.open(f).convert("RGBA"))
    return im
def board(rows, out, crop=(0, 0, 596, 760), bg=(236, 232, 245, 255)):
    W, H = crop[2] - crop[0], crop[3] - crop[1]
    n = max(len(r) for r in rows)
    B = Image.new("RGBA", (W * n, H * len(rows)), bg)
    for y, r in enumerate(rows):
        for x, args in enumerate(r):
            B.alpha_composite(figure(*args).crop(crop), (x * W, y * H))
    B.save(out)
    return B
