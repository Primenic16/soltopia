"""Lead QC 2026-12-12: the front hair's inner edge must not run as a straight vertical line (> 40 px at 4K)
across an eye. Per style: in the eye rows, walk outward from the face centre to the first front-hair pixel on
each side; report runs of rows where that x stays within +-1 px."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
import make_hair_only as mo
EYES = mo.EYES
def runs(a, g):
    y0, y1, x0, x1 = EYES[g]
    cx = (x0 + x1) // 2
    out = []
    for side in (-1, 1):
        xs = []
        for y in range(y0, y1):
            row = a[y]
            rng = range(cx, x0 - 1, -1) if side < 0 else range(cx, x1 + 1)
            x = next((x for x in rng if row[x] > 0.5), None)
            xs.append(x)
        start = 0
        for i in range(1, len(xs) + 1):
            if i == len(xs) or xs[i] is None or xs[start] is None or abs(xs[i] - xs[start]) > 1:
                if xs[start] is not None and i - start > 40:
                    out.append((side, y0 + start, i - start, xs[start]))
                start = i
    return out
if __name__ == "__main__":
    for g in ("female", "male"):
        for f in sorted((mo.HD / g).glob("hair_*.png")):
            _, fr, bk = next(mo.layers(g, f, only="black"))
            r = runs(fr[..., 3] / 255.0, g)
            if r:
                print(g, f.stem, r)
