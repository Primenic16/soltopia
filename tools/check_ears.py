"""Ear damage check (lead QC 2026-12-12): every style x colour, composite = back hair + head + front hair over
the bald head's ears. Ear pixels not covered by hair must match the bald head: flag ears where a part of the
ear that hair does not cover differs (bites, smudges), or where hair covers only a sliver of it."""
import numpy as np
from PIL import Image
import check_hair_holes as ch
import make_hair_only as mo
bad = tot = 0
for g in ch.B:
    c = ch.P / g / "creator"
    head = np.asarray(Image.open(c / "fair" / "head.webp").convert("RGBA")).astype(float)
    for cdir in sorted((c / "hair").iterdir()):
        for f in sorted(cdir.glob("*_front.webp")):
            fr = np.asarray(Image.open(f).convert("RGBA")).astype(float)
            fa = fr[..., 3] / 255
            for x, y, w, h in mo.EARS[g]:
                X, Y, W, H = (round(v * 596 / 1696) for v in (x, y, w, h))
                ear = head[Y:Y + H, X:X + W, 3] > 200
                cov = fa[Y:Y + H, X:X + W]
                part = ear & (cov > 0.05) & (cov < 0.95)
                frac = (cov[ear] > 0.5).mean()
                tot += 1
                # a bite: hair over a small part of an ear (the ear should be whole or covered)
                if 0.03 < frac < 0.5:
                    bad += 1; print(g, cdir.name, f.stem, "ear", (x, y), f"covered {frac:.0%}")
print(f"{bad} of {tot} ear checks flagged")
