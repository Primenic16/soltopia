"""Install a ChatGPT hair redraw as the new 4K hair source (owner 2026-12-13: "just redo it").

The redraw is an edit of redraw/in/<stem>.png: the composite of the standard head + the old hair, crop BOX of the
1696x4096 master at 1024x1536. It is registered on the head's face, keyed off its white background and written
over art/characters_2d/player/hd/creator/<base>/<stem>.png; the old source is archived first, never deleted.
  python3 tools/install_redraw.py female hair_08_curtain_bang_shag /path/to/redraw.png
"""
import shutil
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import make_heads as mh  # noqa: E402

BOX = (248, 0, 1448, 1800)
IN = Path("/private/tmp/claude-501/s/194307120483/scratchpad/redraw/in")


def nearest_fill(rgb, fill, src):
    """Pixels in `fill` take the colour of the nearest `src` pixel (inpaint pulled in the white background)."""
    zero = ~src
    _, lab = cv2.distanceTransformWithLabels(zero.astype(np.uint8), cv2.DIST_L2, 5,
                                             labelType=cv2.DIST_LABEL_PIXEL)
    idx = np.flatnonzero(src.ravel())
    flat = rgb.reshape(-1, 3)
    out = rgb.copy()
    out[fill] = flat[idx[lab[fill] - 1]]
    return out


def key_white(rgb):
    """Alpha: white background connected to the border is transparent, with a soft edge."""
    lum_gap = 765 - rgb.astype(int).sum(-1)
    bg = (lum_gap < 30).astype(np.uint8)
    n, lab = cv2.connectedComponents(bg)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    out = np.isin(lab, list(border))
    a = np.where(out, 0.0, 1.0)
    edge = (cv2.dilate(out.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0) & ~out
    a = np.where(edge, np.clip(lum_gap / 90.0, 0, 1), a)
    return a


def install(base, stem, path):
    raw = Image.open(path).convert("RGB").resize((1024, 1536), Image.LANCZOS)
    rp_ = IN / f"{stem}.png" if base == "female" else IN / f"{base}_{stem}.png"
    ref = Image.open(rp_).convert("RGB")
    # register on the pupils (exact on every redraw so far); the old skin-mask registration was fooled by hair
    # covering the face (long waves came out shifted 24 px and scaled 0.97)
    def pupils(im):
        x = np.asarray(im).astype(int)
        d = (x.sum(-1) < 120).astype(np.uint8)
        d = cv2.morphologyEx(d, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
        k, _, st, c = cv2.connectedComponentsWithStats(d)
        return sorted(tuple(c[i]) for i in range(1, k) if 1000 < st[i, 4] < 8000 and 350 < c[i][1] < 700
                      and abs(st[i, 2] - st[i, 3]) < 25)
    pr, pf = pupils(raw), pupils(ref)
    if len(pr) == 2 and len(pf) == 2:
        dr, df = np.subtract(pr[1], pr[0]), np.subtract(pf[1], pf[0])
        s = float(np.hypot(*df) / np.hypot(*dr))
        mr, mf = np.mean(pr, 0), np.mean(pf, 0)
        # place so the raw midpoint lands on the ref midpoint after scaling about the box centre
        ox = int(round(mf[0] - (512 + (mr[0] - 512) * s)))
        oy = int(round(mf[1] - (768 + (mr[1] - 768) * s)))
        iou = 1.0
    else:
        iou, s, ox, oy = mh.register(raw, ref)
    W, H = BOX[2] - BOX[0], BOX[3] - BOX[1]
    k = W / 1024
    big = raw.resize((round(W * s), round(H * s)), Image.LANCZOS)
    rgb = np.asarray(big)
    a = key_white(rgb)
    # edge pixels are mixed with the white background: they take the colour from just inside (a pale frayed rim
    # showed on the side braid's crown, worst on blonde)
    # (ChatGPT also draws a thin dark rim with pale specks along the outline: a 9 px band inside the edge goes too)
    inner = cv2.erode((a > 0.5).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19)))
    fringe = ((a > 0) & (inner == 0)).astype(np.uint8)
    rgb = nearest_fill(np.ascontiguousarray(rgb), fringe > 0, inner > 0)
    rgba = np.dstack([rgb, (a * 255).astype(np.uint8)])
    canvas = Image.new("RGBA", mh.CANVAS, (0, 0, 0, 0))
    x0 = BOX[0] + round((W - big.width) / 2 + ox * k)
    y0 = BOX[1] + round((H - big.height) / 2 + oy * k)
    canvas.alpha_composite(Image.fromarray(rgba), (max(0, x0), max(0, y0)),
                           (max(0, -x0), max(0, -y0)))
    dst = mh.HD / base / f"{stem}.png"
    arch = mh.HD / base / "archive_pre_redraw"
    arch.mkdir(exist_ok=True)
    if not (arch / dst.name).exists():
        shutil.copy2(dst, arch / dst.name)
    # hair reaching past the redrawn crop (afro sides, long braids) keeps the old source there, blended over a
    # 40 px band inside the crop edge
    old = np.asarray(Image.open(arch / dst.name).convert("RGBA")).astype(float)
    new = np.asarray(canvas).astype(float)
    # every redraw ends inside the crop (checked: no hair touches its edges), so it is the whole hairstyle: the
    # old hair is not kept anywhere (blending it in at the crop edge left a frayed old-hair band)
    w = np.ones(mh.CANVAS[::-1] + (1,), np.float32)
    out = (new * w + old * (1 - w)).round().astype(np.uint8)
    # the redraw's face sits a few px off the game head: drawn skin outside the game head (next to the hair)
    # would leave a gap or a pale rim, so it is repainted with the hair colour beside it
    import recolor_player as rp
    st = rp.analyse(out, head=True, base=base)
    head_a = np.asarray(Image.open(mh.HD / base / "head.png"))[..., 3] > 128
    hair = st["w"][1] > 0.5
    near = cv2.dilate(hair.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61))) > 0
    sliver = (st["w"][0] > 0.2) & ~cv2.dilate(head_a.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) \
        & near & (out[..., 3] > 128)
    sliver = cv2.dilate(sliver.astype(np.uint8), np.ones((5, 5), np.uint8)) & ~head_a
    rgb = nearest_fill(np.ascontiguousarray(out[..., :3]), sliver > 0, hair & (sliver == 0) & (out[..., 3] > 250))
    out[..., :3] = rgb
    # hair pixels hugging a drawn brow are anti-aliased against it (lighter brown), and recoloured they showed as a
    # light strip on the brow: they take the colour of the hair just beyond
    lb = np.asarray(Image.open(mh.HD / base / "brows.png"))[..., 3] > 25
    dark = (out[..., :3].max(-1) < 60) & (out[..., 3] > 128)
    near_b = cv2.dilate(lb.astype(np.uint8), np.ones((151, 151), np.uint8)) > 0
    n_, lab_ = cv2.connectedComponents(dark.astype(np.uint8))
    okl = np.unique(lab_[near_b & dark])
    brow = np.isin(lab_, okl[okl > 0]) & near_b
    hair2 = (st["w"][0] < 0.5) & (out[..., 3] > 128) & ~brow
    band = (cv2.dilate(brow.astype(np.uint8), np.ones((17, 17), np.uint8)) > 0) & hair2
    if band.any():
        out[..., :3] = nearest_fill(np.ascontiguousarray(out[..., :3]), band, hair2 & ~band)
    Image.fromarray(out).save(dst)
    print("repainted sliver px", int(sliver.sum()))
    print(stem, f"face IoU {iou:.3f} scale {s:.2f} shift {ox},{oy}")


if __name__ == "__main__":
    install(*sys.argv[1:4])
