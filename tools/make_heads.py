"""Standard bald head + neck per gender, with brows on their own layer (owner spec 2026-12-12).

Every hair style used to carry its own face; now there is ONE head per gender and hair layers hold hair only.
Source: art/source/heads/bald_<base>.png, ChatGPT edits of the 4K crop BOX (head + neck) of the old
athletic build with a short style, so the head lands where today's faces are.
Output (4K masters, gitignored):  art/characters_2d/player/hd/creator/<base>/head.png, brows.png
Game files: public/art/flat/player/<base>/creator/<skin>/head.webp (9 skins)
            public/art/flat/player/<base>/creator/brows/<hairColour>.webp
  python3 tools/make_heads.py
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import recolor_player as rp  # noqa: E402

REPO = Path(__file__).resolve().parent.parent
SRC = REPO / "art/source/heads"
HD = REPO / "art/characters_2d/player/hd/creator"
WEB = REPO / "public/art/flat/player"
BOX = (448, 60, 1248, 1260)  # on the 1696x4096 master; the drawings are this box at 1024x1536
CANVAS = (1696, 4096)


def hsv(rgb):
    return rp.hsv(rgb)


def register(raw, ref):
    """Scale/shift the drawing so its face (eyes to chin) matches the reference face."""
    def skin(a):
        h, s, v = hsv(a)
        return (h > 10) & (h < 45) & (s > 0.3) & (v > 0.4)
    A = np.asarray(raw.convert("RGB")).astype(float)
    B = np.asarray(ref.convert("RGB")).astype(float)
    q = 4
    rb = skin(B)[::q, ::q]
    ys = np.nonzero(rb.any(1))[0]
    band = (ys.min() + (ys.max() - ys.min()) * 0.35, ys.max())  # below the hairline
    best = None
    for s in np.arange(0.94, 1.065, 0.01):
        im = Image.fromarray(A.astype(np.uint8)).resize((round(1024 * s / q), round(1536 * s / q)))
        sa = skin(np.asarray(im).astype(float))
        for dy in range(-20, 21):
            for dx in range(-20, 21):
                C = np.zeros_like(rb)
                oy = round((1536 / q - sa.shape[0]) / 2) + dy
                ox = round((1024 / q - sa.shape[1]) / 2) + dx
                ya, yb = max(0, oy), min(C.shape[0], oy + sa.shape[0])
                xa, xb = max(0, ox), min(C.shape[1], ox + sa.shape[1])
                C[ya:yb, xa:xb] = sa[ya - oy:yb - oy, xa - ox:xb - ox]
                r0, r1 = int(band[0]), int(band[1])
                inter = (C[r0:r1] & rb[r0:r1]).sum()
                uni = (C[r0:r1] | rb[r0:r1]).sum()
                if best is None or inter / uni > best[0]:
                    best = (inter / uni, s, ox * q, oy * q)
    return best


def cut(rgb):
    """Head + neck alpha: the warm skin mass plus everything enclosed by it (eyes, brows, mouth)."""
    h, s, v = hsv(rgb)
    warm = ((h > 5) & (h < 50) & (s > 0.22)) | (v < 0.45)
    warm = cv2.morphologyEx(warm.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(warm)
    big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
    m = (lab == big).astype(np.uint8)
    ff = m.copy()
    pad = np.zeros((m.shape[0] + 2, m.shape[1] + 2), np.uint8)
    cv2.floodFill(ff, pad, (0, 0), 1)
    m = m | (1 - ff)  # fill holes
    # soft edge from saturation against the white/pale-pink surroundings
    soft = np.clip((s - 0.08) / 0.2, 0, 1)
    edge = cv2.dilate(m, np.ones((5, 5), np.uint8)) - cv2.erode(m, np.ones((5, 5), np.uint8))
    a = np.where(edge > 0, np.minimum(soft, cv2.dilate(m, np.ones((5, 5), np.uint8))), m.astype(float))
    return a


def bleed(rgb, solid):
    """Edge pixels take the colour of the nearest solid pixel (no white fringe)."""
    d, idx = cv2.distanceTransformWithLabels((1 - solid).astype(np.uint8), cv2.DIST_L2, 5,
                                             labelType=cv2.DIST_LABEL_PIXEL)
    zy, zx = np.nonzero(solid)
    lut = np.zeros((idx.max() + 1, 2), np.int64)
    lut[idx[zy, zx]] = np.stack([zy, zx], 1)
    yy, xx = lut[idx].transpose(2, 0, 1)
    return rgb[yy, xx]


def brows_mask(rgb, alpha):
    """The two dark shapes highest on the face are the brows."""
    h, s, v = hsv(rgb)
    dark = ((v < 0.32) & (alpha > 0.9)).astype(np.uint8)
    n, lab, st, cen = cv2.connectedComponentsWithStats(dark)
    # the two topmost sizeable dark shapes are the brows (a strict width > 2 x height test missed some)
    cand = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 400 and st[i, cv2.CC_STAT_WIDTH] > 1.3 * st[i, cv2.CC_STAT_HEIGHT]]
    cand = sorted(cand, key=lambda i: cen[i][1])[:2]
    m = np.isin(lab, cand).astype(np.uint8)
    return cv2.dilate(m, np.ones((5, 5), np.uint8)), v


def make(base):
    raw = Image.open(SRC / f"bald_{base}.png").convert("RGB")
    ref = Image.open(SRC / f"ref_{base}.png").convert("RGB")
    score, s, ox, oy = register(raw, ref)
    print(base, "face IoU", round(score, 3), "scale", round(s, 3), "shift", ox, oy)
    big = raw.resize((round(1024 * s), round(1536 * s)), Image.LANCZOS)
    reg = Image.new("RGB", (1024, 1536), "white")
    reg.paste(big, (ox, oy))
    rgb = np.asarray(reg).astype(float)
    a = cut(rgb)
    rgb = bleed(rgb, (a > 0.99).astype(np.uint8)).astype(float)
    bm, v = brows_mask(rgb, a)
    # brows layer: black, alpha from darkness; head: brows painted over with the skin around them
    brow_a = np.clip((0.6 - v) / 0.35, 0, 1) * bm
    brows = np.dstack([np.full_like(v, 20), np.full_like(v, 18), np.full_like(v, 20), brow_a * 255])
    head_rgb = cv2.inpaint(rgb.astype(np.uint8), cv2.dilate(bm, np.ones((7, 7), np.uint8)), 9, cv2.INPAINT_TELEA)
    head = np.dstack([head_rgb.astype(float), a * 255])

    def place(arr):
        w, h = BOX[2] - BOX[0], BOX[3] - BOX[1]
        im = Image.fromarray(arr.round().clip(0, 255).astype(np.uint8), "RGBA").resize((w, h), Image.LANCZOS)
        out = Image.new("RGBA", CANVAS, (0, 0, 0, 0))
        out.alpha_composite(im, (BOX[0], BOX[1]))
        return out
    d = HD / base
    d.mkdir(parents=True, exist_ok=True)
    place(head).save(d / "head.png")
    place(brows).save(d / "brows.png")
    return d / "head.png", d / "brows.png"


def tones(base):
    head = np.asarray(Image.open(HD / base / "head.png").convert("RGBA"))
    st = rp.analyse(head, head=False)
    for sk, col in rp.SKINS.items():
        im = Image.fromarray(rp.recolor(head, col, None, st))
        out = WEB / base / "creator" / sk / "head.webp"
        out.parent.mkdir(parents=True, exist_ok=True)
        im.resize((596, 1440), Image.LANCZOS).save(out, quality=90, method=4)
    brows = Image.open(HD / base / "brows.png").convert("RGBA")
    ba = np.asarray(brows).astype(float)
    for hc, ramp in rp.HAIRS.items():
        if hc == "black" or ramp is None and hc not in rp.EXTRA_MIDS:
            col = (20, 18, 20) if hc in ("black", "dark_brown") else None
            if hc == "dark_brown":
                col = (52, 34, 26)
        else:
            col = rp.HAIRS[hc][0] if rp.HAIRS[hc] else tuple(int(c * 0.55) for c in rp.EXTRA_MIDS[hc])
        o = ba.copy()
        o[..., :3] = col
        out = WEB / base / "creator" / "brows" / f"{hc}.webp"
        out.parent.mkdir(parents=True, exist_ok=True)
        Image.fromarray(o.astype(np.uint8), "RGBA").resize((596, 1440), Image.LANCZOS).save(out, quality=90, method=4)


if __name__ == "__main__":
    for base in sys.argv[1:] or ["female", "male"]:
        make(base)
        tones(base)


def trim_body(body, head_a, reach=70):
    """Remove the body's own neck where it would peek out beside the standard neck: skin pixels above the
    neck's bottom row, within `reach` px of the neck's sides, that the head does not cover."""
    h, s, v = hsv(body[..., :3].astype(float))
    skin = (h > 5) & (h < 50) & (s > 0.22) & (body[..., 3] > 0)
    ys, xs = np.nonzero(head_a > 0.5)
    bottom = ys.max()
    out = body.copy()
    rows = range(bottom - 400, bottom - 70)  # not at the collar: the neck's soft bottom edge needs skin under it
    for y in rows:
        cols = np.nonzero(head_a[y] > 0.5)[0]
        if not len(cols):
            continue
        x0, x1 = cols.min(), cols.max()
        for xa, xb in ((max(0, x0 - reach), x0), (x1 + 1, min(body.shape[1], x1 + 1 + reach))):
            seg = skin[y, xa:xb]
            out[y, xa:xb, 3] = np.where(seg, 0, out[y, xa:xb, 3])
    return out


def match_chest(body, head_a, head_rgb):
    """The body's skin inside the tee scoop was drawn darker than the standard neck, so it read as a patch
    under the neck (owner 2026-12-12). Scale it to the neck's bottom colour; drawn collarbone shading keeps its
    relative shade."""
    ys, xs = np.nonzero(head_a > 0.5)
    y1 = ys.max()
    nb = head_rgb[y1 - 30:y1 - 10][head_a[y1 - 30:y1 - 10] > 0.98].mean(0)
    h, s, v = hsv(body[..., :3].astype(float))
    skin = (h > 5) & (h < 50) & (s > 0.22) & (body[..., 3] > 0)
    cx = int(xs[ys > y1 - 40].mean())
    reg = np.zeros(skin.shape, bool)
    reg[y1 - 60:y1 + 320, cx - 320:cx + 320] = True
    m = skin & reg & (head_a < 0.98)
    # only the skin patch inside the neckline (touching the neck), not the arms that also fall in the box
    n, lab, _, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8))
    touch = np.unique(lab[cv2.dilate((head_a > 0.5).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0])
    m = np.isin(lab, touch[touch > 0])
    if m.sum() < 50:
        return body
    ch = np.median(body[..., :3][m & (head_a < 0.02)].astype(float), 0) if (m & (head_a < 0.02)).any() else nb
    ratio = nb / np.maximum(ch, 1)
    out = body.copy().astype(float)
    out[..., :3][m] = np.clip(out[..., :3][m] * ratio, 0, 255)
    return out.round().astype(np.uint8)


def tee_rib(body, head_a, width=26):
    """Owner/lead 2026-12-12: the pale tee collar melted into the pale background. A slightly darker crew-neck
    rib along the neckline, soft on its outer side. Only pale tee pixels next to the neck/scoop skin change."""
    rgb = body[..., :3].astype(float)
    h, s, v = hsv(rgb)
    tee = (s < 0.2) & (v > 0.82) & (body[..., 3] > 200)
    skin = (h > 5) & (h < 50) & (s > 0.22) & (body[..., 3] > 0)
    ys, xs = np.nonzero(head_a > 0.5)
    y1 = ys.max()
    cx = int(xs[ys > y1 - 40].mean())
    reg = np.zeros(tee.shape, bool)
    reg[y1 - 120:y1 + 360, cx - 380:cx + 380] = True
    n, lab, _, _ = cv2.connectedComponentsWithStats((skin & reg | (head_a > 0.5)).astype(np.uint8))
    touch = np.unique(lab[(head_a > 0.5)])
    neck = np.isin(lab, touch[touch > 0]) & reg
    d = cv2.distanceTransform((~neck).astype(np.uint8), cv2.DIST_L2, 5)
    w = np.clip((width + 6 - d) / 6.0, 0, 1) * tee * reg
    w = cv2.GaussianBlur(w.astype(np.float32), (0, 0), 1.0)
    rib = rgb * np.array([0.93, 0.84, 0.85])
    out = body.copy()
    out[..., :3] = (rgb * (1 - w[..., None]) + rib * w[..., None]).round().clip(0, 255).astype(np.uint8)
    return out
