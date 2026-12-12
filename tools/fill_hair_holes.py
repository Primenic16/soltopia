"""Run after make_hair_only.py. Pockets of background enclosed by a style's hair and a body (long hair lying on
the arm) are filled in that style's back layer, in the colour of the nearest back-hair pixel, for every colour.
The union over the gender's 4 builds is used, so each back layer stays one file for all builds."""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
import check_hair_holes as ch
def bleed(rgb, solid):
    d, idx = cv2.distanceTransformWithLabels((1 - solid).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    zy, zx = np.nonzero(solid); lut = np.zeros((idx.max() + 1, 2), np.int64); lut[idx[zy, zx]] = np.stack([zy, zx], 1)
    yy, xx = lut[idx].transpose(2, 0, 1); return rgb[yy, xx]
def pockets(g, b, f):
    c = ch.P / g / "creator"
    front, back = ch.A(f), ch.A(str(f).replace("_front", "_back"))
    tot = 1 - (1 - back) * (1 - ch.A(c / "golden" / f"build_{b}.webp")) * (1 - ch.A(c / "golden" / "head.webp")) * (1 - front)
    solid = (tot > 0.5).astype(np.uint8); ff = solid.copy()
    cv2.floodFill(ff, np.zeros((ff.shape[0] + 2, ff.shape[1] + 2), np.uint8), (0, 0), 2)
    hole = ff == 0
    near = cv2.dilate(((front > 0.5) | (back > 0.5)).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    n, lab = cv2.connectedComponents(hole.astype(np.uint8)); hit = np.unique(lab[hole & near])
    out = np.isin(lab, hit[hit > 0])
    # see-through slivers (< 25 px) between the head and the hair in the same row
    hd = ch.A(c / "golden" / "head.webp") > 0.5
    hm = (front > 0.5) | (back > 0.5)
    ys = np.nonzero(hd.any(1))[0]
    for y in range(ys.min(), ys.max() + 1):
        hx = np.nonzero(hd[y])[0]
        for x0, step in ((hx.min() - 1, -1), (hx.max() + 1, 1)):
            x, n = x0, 0
            while 0 <= x < solid.shape[1] and not solid[y, x] and n < 25:
                x += step; n += 1
            if 0 < n < 25 and 0 <= x < solid.shape[1] and hm[y, x]:
                lo, hi = sorted((x0, x))
                out[y, lo:hi + 1] = True
    return out
n = 0
for g, bs in ch.B.items():
    for f in sorted((ch.P / g / "creator" / "hair" / "black").glob("*_front.webp")):
        u = np.zeros((1440, 596), bool)
        for b in bs:
            u |= pockets(g, b, f)
        if not u.any():
            continue
        u = cv2.dilate(u.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        for cdir in (ch.P / g / "creator" / "hair").iterdir():
            p = cdir / f.name.replace("_front", "_back")
            im = np.asarray(Image.open(p).convert("RGBA")).copy()
            fr = np.asarray(Image.open(cdir / f.name).convert("RGBA"))
            flat = np.median(fr[..., :3][fr[..., 3] > 240], axis=0) * 0.72
            im[..., :3][u] = flat.round().astype(np.uint8); im[..., 3][u] = 255
            Image.fromarray(im).save(p, quality=90, method=4)
        n += 1; print(g, f.stem, int(u.sum()), "px filled")
print(n, "styles patched")
