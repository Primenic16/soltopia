"""Shop clothes on the swim base.

ChatGPT draws each outfit on a swim body (art/source/swim/reg_<base>_<build>.png) with every garment in a flat
key colour: tops and dresses magenta, bottoms blue, shoes green (art/source/outfits/<base>_<build>_<outfit>.png).
This tool registers the drawing to the template, upscales it x4, cuts each garment out by its key colour and
keeps its folds as a shade map, placed on the build's 1696x4096 canvas:

    art/characters_2d/player/hd/creator/<base>/clothes/shade/<garment>_<build>.png   (grey shade + alpha)

Colourways are printed into the shade maps by print_colourways() (solid colours or fabrics), giving
public/art/flat/player/<base>/creator/clothes/<item>_<build>.webp (596x1440, same grid as base_<build>.webp).

    python3 tools/make_outfits.py shade [base_build_outfit ...]
    python3 tools/make_outfits.py print
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, str(Path(__file__).parent))
import make_swim_base as msb  # noqa: E402

REPO = Path(__file__).resolve().parent.parent
ROOT = Path(__file__).resolve().parent.parent
SRC = REPO / "art" / "source" / "outfits"
HD = REPO / "art" / "characters_2d" / "player" / "hd" / "creator"
WEB = REPO / "public" / "art" / "flat" / "player"

# which garment each key colour is, per outfit drawing
OUTFITS = {
    "shirtjeans": {"magenta": "tropical_shirt", "blue": "jeans", "green": "sneakers"},
    "maxi": {"magenta": "maxi_dress", "green": "sandals"},
    "gym": {"magenta": "gym_top", "blue": "leggings", "green": "trainers"},
    "linen": {"magenta": "knot_shirt", "blue": "wide_trousers", "green": "espadrilles"},
    "teeshorts": {"magenta": "tee", "blue": "denim_shorts", "green": "sneakers"},
    "tankboard": {"magenta": "tank_top", "blue": "boardshorts", "green": "flip_flops"},
    "openshirt": {"magenta": "open_shirt", "blue": "linen_shorts", "green": "loafers"},
}
KEYS = {"magenta": 302, "blue": 226, "green": 136}  # hue in degrees


def hsv(a):
    a = a / 255.0
    mx, mn = a.max(-1), a.min(-1)
    d = mx - mn + 1e-9
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.where(mx == r, (g - b) / d % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return h, (mx - mn) / (mx + 1e-9), mx


def garment_masks(rgb):
    """Soft mask per key colour: hue near the key, saturated; edge pixels against white fade with saturation."""
    h, s, v = hsv(rgb.astype(float))
    out = {}
    for k, hue in KEYS.items():
        dh = np.abs((h - hue + 180) % 360 - 180)
        tol = 44 if k == "green" else 28  # drawn shoe greens drift toward yellow-green
        m = np.clip((tol - dh) / 10, 0, 1) * np.clip((s - 0.18) / 0.3, 0, 1) * (v > 0.2)
        out[k] = m
    return out, v


def skin(im):
    h, s, v = hsv(np.asarray(im.convert("RGB")).astype(float))
    return (h > 12) & (h < 42) & (s > 0.35) & (v > 0.35)


def register_skin(raw, ref):
    """Scale and shift the outfit drawing so its visible skin (neck, arms, hands, feet) lands on the template's
    skin: score = share of the drawing's skin that falls on template skin, minus share that falls on white."""
    q = 4
    R = skin(ref)[::q, ::q]
    W = (np.asarray(ref.convert("RGB")).min(-1) > 235)[::q, ::q]
    rm = np.asarray(ref.convert("RGB")).min(-1) < 235
    ry = np.nonzero(rm.any(1))[0]
    om = np.asarray(raw.convert("RGB")).min(-1) < 235
    oy_ = np.nonzero(om.any(1))[0]
    s0 = (ry[-1] - ry[0]) / (oy_[-1] - oy_[0])
    best = None
    for s in np.arange(s0 * 0.9, s0 * 1.1, 0.005):
        sm = raw.resize((round(raw.width * s / q), round(raw.height * s / q)), Image.BILINEAR)
        S = skin(sm)
        n = S.sum()
        for dx in range(-24, 25):
            for dy in range(-24, 25):
                ox = (R.shape[1] - S.shape[1]) // 2 + dx
                oy = ry[0] // q - round(oy_[0] * s / q) + dy
                C = np.zeros_like(R)
                ya, yb = max(0, oy), min(R.shape[0], oy + S.shape[0])
                xa, xb = max(0, ox), min(R.shape[1], ox + S.shape[1])
                if ya >= yb or xa >= xb:
                    continue
                C[ya:yb, xa:xb] = S[ya - oy:yb - oy, xa - ox:xb - ox]
                sc = ((C & R).sum() - 2 * (C & W).sum()) / n
                if best is None or sc > best[0]:
                    best = (sc, s, ox * q, oy * q)
    sc, s, ox, oy = best
    sm = raw.resize((round(raw.width * s), round(raw.height * s)), Image.LANCZOS)
    out = Image.new("RGB", ref.size, "white")
    out.paste(sm, (ox, oy))
    return out, sc


SHOES = {"sneakers", "flip_flops", "trainers", "sandals", "espadrilles", "loafers"}


def to_canvas(arr, sc, ox, oy):
    """An array on the x4 ref canvas -> the build's 1696x4096 canvas (float, same channels)."""
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
    im = im.resize((round(im.width * sc), round(im.height * sc)), Image.LANCZOS)
    a = np.asarray(im).astype(float)
    out = np.zeros((4096, 1696) + a.shape[2:], float)
    ya, xa = max(0, oy), max(0, ox)
    yb, xb = min(4096, oy + a.shape[0]), min(1696, ox + a.shape[1])
    out[ya:yb, xa:xb] = a[ya - oy:yb - oy, xa - ox:xb - ox]
    return out


def fit_shoes(layer, base_a, margin=28):
    """Stretch each shoe (left/right half) so it covers its foot: same top, sides and sole at least the foot's."""
    al = layer[..., 3]
    ys, xs = np.nonzero(al > 128)
    if not len(xs):
        return layer
    cx = int(np.median(np.nonzero(base_a > 128)[1]))
    out = np.zeros_like(layer)
    for lo, hi in ((0, cx), (cx, 1696)):
        part = np.zeros_like(layer)
        part[:, lo:hi] = layer[:, lo:hi]
        yy, xx = np.nonzero(part[..., 3] > 128)
        if not len(xx):
            continue
        x0, y0, x1, y1 = xx.min(), yy.min(), xx.max() + 1, yy.max() + 1
        fy, fx = np.nonzero(base_a[y0:, lo:hi] > 128)
        fx0, fx1, fy1 = fx.min() + lo, fx.max() + lo + 1, fy.max() + y0 + 1
        X0, X1, Y1 = min(x0, fx0 - margin), max(x1, fx1 + margin), max(y1, fy1 + margin)
        crop = Image.fromarray(part[y0:y1, x0:x1].clip(0, 255).astype(np.uint8))
        crop = np.asarray(crop.resize((X1 - X0, Y1 - y0), Image.LANCZOS)).astype(float)
        reg = out[y0:Y1, X0:X1]
        reg[:] = np.where(crop[..., 3:4] > reg[..., 3:4], crop, reg)
    return out


def extend(layers, base_a, drawn_skin, base_grey=None, radius=90):
    """Base pixels that poke out beside a garment (opaque in the base, not skin in the drawing, not covered)
    join the nearest top or bottom garment, taking the shade of its nearest pixel."""
    import cv2
    names = [n for n in layers if n not in SHOES]
    if not names:
        return layers
    cover = np.zeros(base_a.shape, bool)
    for l in layers.values():
        cover |= l[..., 3] > 128
    near_skin = cv2.dilate((drawn_skin > 0.3).astype(np.uint8), np.ones((31, 31), np.uint8)) > 0
    # nothing grows up the neck: start below the first row where the body is twice its neck width
    w = (base_a > 128).sum(1)
    top = int(np.nonzero(w > 0)[0][0])
    shoulder = next(y for y in range(top + 20, top + 600) if w[y] > 2 * w[top + 20])
    poke = (base_a > 128) & ~cover & (drawn_skin < 0.5) & ~near_skin
    poke[:shoulder] = False
    # never grow a garment upward past its own top edge (tank straps would climb the shoulders)
    import cv2 as _cv
    g = np.zeros(base_a.shape, np.uint8)
    for n in names:
        g |= (layers[n][..., 3] > 128).astype(np.uint8)
    g = _cv.dilate(g, np.ones((1, 2 * radius + 1), np.uint8))
    has = g.any(0)
    coltop = np.where(has, g.argmax(0), base_a.shape[0])
    poke &= np.arange(base_a.shape[0])[:, None] >= coltop[None, :] - 90
    if base_grey is not None:  # the grey swimsuit never shows through a garment's gaps (a V neck, an armhole)
        poke |= base_grey & ~cover
    lab = np.zeros(base_a.shape, np.int32)
    for i, n in enumerate(names, 1):
        lab[layers[n][..., 3] > 128] = i
    src = (lab == 0).astype(np.uint8)
    dist, idx = cv2.distanceTransformWithLabels(src, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    # idx labels each zero pixel (a garment pixel); map label -> that pixel's coordinates
    zy, zx = np.nonzero(src == 0)
    lut = np.zeros((idx.max() + 1, 2), np.int64)
    lut[idx[zy, zx]] = np.stack([zy, zx], 1)
    py, px = np.nonzero(poke & (dist < radius))
    ny, nx = lut[idx[py, px]].T
    g = lab[ny, nx]
    for i, n in enumerate(names, 1):
        sel = g == i
        l = layers[n]
        l[py[sel], px[sel], :3] = l[ny[sel], nx[sel], :3]
        l[py[sel], px[sel], 3] = base_a[py[sel], px[sel]]
    return layers


def shade(base, build, outfit, meta):
    raw = Image.open(SRC / f"{base}_{build}_{outfit}.png").convert("RGB")
    ref = Image.open(msb.SRC / f"reg_{base}_{build}.png").convert("RGB")
    reg, iou = register_skin(raw, ref)
    if (SRC / "reg").is_dir():
        reg.save(SRC / "reg" / f"{base}_{build}_{outfit}.png")
    import hashlib
    (HD / "_x4cache").mkdir(parents=True, exist_ok=True)  # hd/ is gitignored
    cache = HD / "_x4cache" / f"{base}_{build}_{outfit}_{hashlib.md5(reg.tobytes()).hexdigest()[:10]}.png"
    if cache.exists():
        big = np.asarray(Image.open(cache).convert("RGB")).astype(float)
    else:
        x4 = msb.esrgan(reg)
        x4.save(cache)
        big = np.asarray(x4).astype(float)
    masks, v = garment_masks(big)
    m = meta[f"{base}_{build}"]
    sc = 1 / (m["s"] * 4)
    ox = round(m["bb"][0] - m["x"] / m["s"])
    oy = round(m["bb"][1] - m["y"] / m["s"])
    base_a = np.asarray(Image.open(HD / base / f"base_{build}.png"))[..., 3].astype(float)
    h, s_, vv = hsv(big)
    sk = ((h > 12) & (h < 42) & (s_ > 0.35) & (vv > 0.35)).astype(float) * 255
    drawn_skin = to_canvas(sk, sc, ox, oy) / 255
    layers = {}
    for key, garment in OUTFITS[outfit].items():
        mk = masks[key]
        if mk.sum() < 2000:
            continue
        med = np.median(v[mk > 0.9]) if (mk > 0.9).any() else 1
        sh = np.clip(v / med, 0.55, 1.12)
        g = np.dstack([sh * 200, sh * 200, sh * 200, mk * 255])
        layers[garment] = to_canvas(g, sc, ox, oy)
    import cv2
    for n, l in layers.items():
        l[..., 3] = np.clip(l[..., 3] * 1.8, 0, 255)  # light panels came out see-through; garments are opaque
        solid = (l[..., 3] > 128).astype(np.uint8)
        k, lab, st, _ = cv2.connectedComponentsWithStats(solid)
        if k > 2:  # drop stray bits (strap wedges above the shoulders), keep anything sizeable (two shoes)
            big = st[1:, cv2.CC_STAT_AREA].max()
            drop = [i for i in range(1, k) if st[i, cv2.CC_STAT_AREA] < 0.03 * big]
            if drop:
                near = cv2.dilate(np.isin(lab, drop).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
                keep = cv2.dilate(np.isin(lab, [i for i in range(1, k) if i not in drop]).astype(np.uint8),
                                  np.ones((5, 5), np.uint8)) > 0
                l[near & ~keep, 3] = 0
    for n in list(layers):
        if n in SHOES:
            layers[n] = fit_shoes(layers[n], base_a)
    b = np.asarray(Image.open(HD / base / f"base_{build}.png")).astype(float)
    bh, bs, bv = hsv(b[..., :3])
    base_grey = (b[..., 3] > 128) & (bs < 0.12) & (bv > 0.3)
    layers = extend(layers, base_a, drawn_skin, base_grey)
    d = HD / base / "clothes" / "shade"
    d.mkdir(parents=True, exist_ok=True)
    for n, l in layers.items():
        Image.fromarray(l.round().clip(0, 255).astype(np.uint8), "RGBA").save(d / f"{n}_{build}.png")
    return round(float(iou), 3), sorted(layers)


def print_layer(shade_rgba, colour=None, fabric=None):
    """Colour or fabric times the shade map (shade 200 = the colour itself)."""
    a = np.asarray(shade_rgba).astype(float)
    s = a[..., 0:1] / 200.0
    if fabric is not None:
        H, W = a.shape[:2]
        f = np.asarray(fabric.convert("RGB")).astype(float)
        reps = (int(np.ceil(H / f.shape[0])), int(np.ceil(W / f.shape[1])), 1)
        base = np.tile(f, reps)[:H, :W]
    else:
        base = np.array(colour, float)[None, None, :]
    rgb = np.clip(base * s, 0, 255)
    return Image.fromarray(np.dstack([np.broadcast_to(rgb, a.shape[:2] + (3,)), a[..., 3:4]]).round().astype(np.uint8),
                           "RGBA")


PRINT_NAMES = ["hibiscus", "waves", "suns", "palms", "shells", "pineapple"]
PALETTES = {  # background, main motif, accent
    "sunset": ((255, 138, 101), (255, 214, 92), (214, 51, 132)),
    "lagoon": ((20, 170, 170), (255, 255, 255), (16, 52, 110)),
    "solana": ((120, 60, 220), (40, 230, 170), (245, 240, 255)),
    "sand": ((246, 232, 205), (214, 98, 70), (120, 160, 120)),
    "night": ((24, 34, 74), (255, 120, 170), (255, 205, 90)),
    "sky": ((140, 205, 245), (255, 255, 255), (255, 196, 60)),
    "jungle": ((30, 120, 80), (255, 130, 160), (240, 235, 200)),
    "lemon": ((255, 225, 90), (255, 120, 50), (255, 255, 255)),
}
_PRINTS = {}


def print_weights(name, tile=950):
    """Soft (bg, main, accent) weights for one island print, tiled square of `tile` px."""
    if (name, tile) in _PRINTS:
        return _PRINTS[(name, tile)]
    raw = Image.open(ROOT / "art/source/clothes/island_prints_raw.png").convert("RGB")
    i = PRINT_NAMES.index(name)
    xs = [(0, 506), (519, 1017), (1030, 1536)][i % 3]
    ys = [(0, 505), (518, 1024)][i // 3]
    c = np.asarray(raw.crop((xs[0] + 2, ys[0] + 2, xs[1] - 2, ys[1] - 2))).astype(float) / 255
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    main = np.clip(r - b, 0, 1) * np.clip(1 - g, 0, 1)
    acc = np.clip(b - r, 0, 1) * np.clip(1 - g, 0, 1)
    ink = (main + acc) > 0.25
    if name in ("waves", "suns"):
        # dense prints: cut a period whose seams cross as little ink as possible
        def cut(prof, n):
            best = min((prof[i] + prof[j], i, j) for i in range(n // 4) for j in range(3 * n // 4, n))
            return best[1], best[2]
        y0, y1 = cut(ink.mean(1), ink.shape[0])
        x0, x1 = cut(ink.mean(0), ink.shape[1])
        M, A = main[y0:y1, x0:x1], acc[y0:y1, x0:x1]
    else:
        # scattered motifs: keep only whole motifs (none near the swatch edge) and wrap them on a torus
        import cv2
        n, lab = cv2.connectedComponents(cv2.dilate(ink.astype(np.uint8), np.ones((5, 5), np.uint8)))
        e = 16
        edge = set(np.unique(np.r_[lab[:e].ravel(), lab[-e:].ravel(), lab[:, :e].ravel(), lab[:, -e:].ravel()]))
        keep = np.isin(lab, [i for i in range(1, n) if i not in edge])
        ys_, xs_ = np.nonzero(keep)
        gap = int(0.05 * c.shape[0])
        hy, wx = ys_.max() - ys_.min() + gap, xs_.max() - xs_.min() + gap
        M, A = np.zeros((hy, wx)), np.zeros((hy, wx))
        ty, tx = ys_ - ys_.min() + gap // 2, xs_ - xs_.min() + gap // 2
        M[ty, tx], A[ty, tx] = main[ys_, xs_], acc[ys_, xs_]

    def rs(x):
        return np.asarray(Image.fromarray((x * 255).astype(np.uint8)).resize((tile, tile), Image.LANCZOS)) / 255
    M, A = rs(M), rs(A)
    w = np.dstack([np.clip(1 - M - A, 0, 1), M, A])
    _PRINTS[(name, tile)] = w
    return w


SHEETS = {"hibiscus", "palms", "shells", "pineapple"}  # full 2:3 sheets that never tile


def sheet_weights(name, w, h):
    raw = Image.open(ROOT / f"art/source/clothes/print_{name}.png").convert("RGB").resize((w, h), Image.LANCZOS)
    a = np.asarray(raw).astype(float) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    main = np.clip(r - b, 0, 1) * np.clip(1 - g, 0, 1)
    acc = np.clip(b - r, 0, 1) * np.clip(1 - g, 0, 1)
    return np.dstack([np.clip(1 - main - acc, 0, 1), main, acc])


def print_item(shade_rgba, name, palette):
    """Shade map printed with an island print, the print anchored on the garment itself.
    Sheets are scaled to cover the garment (at least 1.3x) so they never repeat; waves and suns tile."""
    a = np.asarray(shade_rgba)
    ys, xs = np.nonzero(a[..., 3] > 20)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    gh, gw = y1 - y0, x1 - x0
    pal = np.array(PALETTES[palette], float) if isinstance(palette, str) else np.array(palette, float)
    if name in SHEETS:
        k = max(1.3, gh / 1536, gw / 1024)
        sw, sh = round(1024 * k), round(1536 * k)
        wts = sheet_weights(name, sw, sh)
        ox = x0 + gw // 2 - sw // 2
        oy = y0 - (sh - gh) // 2 if sh > gh else y0
        oy = min(oy, y0)
    else:
        t = 950
        wts = np.tile(print_weights(name, t), (int(np.ceil(4096 / t)) + 1, int(np.ceil(1696 / t)) + 1, 1))
        ox, oy = x0 + gw // 2 - t // 2 - t * (gw // t + 1), y0 - t // 3
        ox -= t * (ox // t + 1) if ox > 0 else 0
    full = np.zeros((4096, 1696, 3))
    full[...] = pal[0]
    H, W = wts.shape[:2]
    ya, xa = max(0, oy), max(0, ox)
    yb, xb = min(4096, oy + H), min(1696, ox + W)
    full[ya:yb, xa:xb] = np.einsum("hwk,kc->hwc", wts[ya - oy:yb - oy, xa - ox:xb - ox], pal)
    return print_layer(shade_rgba, fabric=Image.fromarray(full.clip(0, 255).astype(np.uint8)))


def fabric(name, palette, tile=950):
    w = print_weights(name, tile)
    pal = np.array(PALETTES[palette], float) if isinstance(palette, str) else np.array(palette, float)
    return Image.fromarray(np.einsum("hwk,kc->hwc", w, pal).clip(0, 255).astype(np.uint8))


if __name__ == "__main__":
    meta = json.loads((msb.SRC / "meta.json").read_text())
    if sys.argv[1] == "shade":
        todo = sys.argv[2:] or sorted(p.stem for p in SRC.glob("*.png"))
        for t in todo:
            base, build, outfit = t.split("_", 2)
            print(t, shade(base, build, outfit, meta), flush=True)
