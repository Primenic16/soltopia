"""Owner check (2026-12-12): background must never show between hair and head.
For every gender x build x style: composite the alpha of back hair, body, head and front hair; flood-fill the
background from the canvas edge; count
- holes: transparent pixels the flood cannot reach (enclosed by hair/head/body);
- slivers: transparent pixels in head rows lying between the head and hair in the same row, within 25 px.
Alpha is the same for every hair colour and skin, so one colour/skin stands for all of them."""
import sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
P = Path(__file__).resolve().parent.parent / "public/art/flat/player"
B = {"female": ("slim", "athletic", "curvy", "plus"), "male": ("slim", "athletic", "broad", "plus")}
def A(p):
    return np.asarray(Image.open(p).convert("RGBA"))[..., 3] / 255.0
def check(g, b, style_file):
    c = P / g / "creator"
    front = A(style_file)
    back = A(str(style_file).replace("_front", "_back"))
    body = A(c / "golden" / f"build_{b}.webp")
    head = A(c / "golden" / "head.webp")
    tot = 1 - (1 - back) * (1 - body) * (1 - head) * (1 - front)
    solid = (tot > 0.5).astype(np.uint8)
    ff = solid.copy()
    mask = np.zeros((ff.shape[0] + 2, ff.shape[1] + 2), np.uint8)
    cv2.floodFill(ff, mask, (0, 0), 2)
    hd = head > 0.5
    hole = ff == 0
    # only holes that touch hair: the body's own gaps (a hand on the hip) are not hair holes
    near_hair = cv2.dilate(((front > 0.5) | (back > 0.5)).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    n, lab = cv2.connectedComponents(hole.astype(np.uint8))
    hit = np.unique(lab[hole & near_hair])
    holes = int(np.isin(lab, hit[hit > 0]).sum())
    if holes and "--where" in sys.argv:
        yy, xx = np.nonzero(np.isin(lab, hit[hit > 0])); print("   at y", yy.min(), yy.max(), "x", xx.min(), xx.max())
    hm = (front > 0.5) | (back > 0.5)
    sl = 0
    ys = np.nonzero(hd.any(1))[0]
    for y in range(ys.min(), ys.max() + 1):
        hx = np.nonzero(hd[y])[0]
        l, r = hx.min(), hx.max()
        row = solid[y]
        for x0, step in ((l - 1, -1), (r + 1, 1)):
            x, n = x0, 0
            while 0 <= x < len(row) and not row[x] and n < 25:
                x += step; n += 1
            if 0 < n < 25 and 0 <= x < len(row) and hm[y, x]:
                sl += n
    return holes, sl
if __name__ == "__main__":
    bad = 0; tot = 0
    for g, bs in B.items():
        for f in sorted((P / g / "creator" / "hair" / "black").glob("*_front.webp")):
            for b in bs:
                h, s = check(g, b, f); tot += 1
                if h or s:
                    bad += 1
                    print(f"{g} {b} {f.stem}: holes {h} px, slivers {s} px")
    print(f"{bad} of {tot} combos flagged")
