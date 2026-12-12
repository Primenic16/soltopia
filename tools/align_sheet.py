"""Put an edited 4-figure sheet back onto the original sheet's frame (owner request 2026-12-11: hand redraw).

ChatGPT returns edits at its own size and nudges figures, but cut_player.py registers builds on the original
1536x1024 frame. Each figure cell of the new sheet is scaled so the figure spans the old figure's height (head
top to shoe bottom), centred on the old head (the cutter registers by the face), and pasted whole onto a sheet
of the original size in the key colour. No silhouette mask: the edit's background already is the key colour, and
a mask by distance to the key leaks into the white tee and sneakers (they sit within ~22 of the lilac).

  python3 tools/align_sheet.py <old.png> <new.png> <out.png>
"""
import sys

import numpy as np
from PIL import Image


def figures(im):
    a = np.asarray(im.convert("RGB")).astype(int)
    key = np.median(np.array([a[3, 3], a[3, -4], a[-4, 3], a[-4, -4]]), axis=0)
    fg = np.abs(a - key).max(axis=2) > 24
    H, W = fg.shape
    out = []
    for c in range(4):
        x0, x1 = c * W // 4, (c + 1) * W // 4
        m = fg[:, x0:x1]
        ys = np.nonzero(m.any(axis=1))[0]
        top, bot = ys.min(), ys.max()
        head = m[top: top + (bot - top) // 8]
        hx = np.nonzero(head.any(axis=0))[0]
        out.append(dict(x0=x0, x1=x1, top=top, bot=bot, hcx=x0 + (hx.min() + hx.max()) / 2))
    return key, out


def main(old_p, new_p, out_p):
    old, new = Image.open(old_p).convert("RGB"), Image.open(new_p).convert("RGB")
    key, fo = figures(old)
    nkey, fn = figures(new)
    print("key old", key, "new", nkey)
    sheet = Image.new("RGB", old.size, tuple(int(v) for v in key))
    for o, n in zip(fo, fn):
        s = (o["bot"] - o["top"]) / (n["bot"] - n["top"])
        crop = new.crop((n["x0"], 0, n["x1"], new.height))
        crop = crop.resize((round(crop.width * s), round(crop.height * s)), Image.LANCZOS)
        dx = round(o["hcx"] - (n["hcx"] - n["x0"]) * s)
        dy = round(o["top"] - n["top"] * s)
        sheet.paste(crop, (dx, dy))
        print(f"figure scale {s:.3f} offset {dx},{dy}")
    sheet.save(out_p)


if __name__ == "__main__":
    main(*sys.argv[1:4])
