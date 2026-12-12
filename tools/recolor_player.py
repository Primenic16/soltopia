"""Skin-tone and hair-colour variants of the QC-passed creator layers (owner request 2026-12-11).

Colours are remapped in code on the 4K masters, so outlines, shapes and alpha stay exactly as approved:
- skin (the warm orange family) keeps its shading by scaling each channel against the source skin base;
- hair (the big dark-brown masses on a head layer) is mapped by lightness onto a 3-colour target ramp;
- eyes, brows, lashes, lips, whites, clothes and shoes are left alone (small dark shapes are not hair).
Mixed edge pixels between hair and skin get a blend of both maps, so no rim appears.

Output: game files only, rebuilt exactly from the 4K masters on every run (the original colours are the
"golden" skin and "dark_brown" hair, written too, so paths are uniform):
  public/art/flat/player/<base>/creator/<skin>/build_<b>.webp, .../<skin>/<hair>/hair_NN_<id>.webp
and adds "skins", "hairColours" and "pattern" to each layers.json.

  python3 tools/recolor_player.py            # everything
  python3 tools/recolor_player.py --board    # only a check board in the scratch folder
"""
import json
import sys
from pathlib import Path

import numpy as np

np.seterr(all="ignore")  # spurious macOS Accelerate matmul warnings
from PIL import Image, ImageFilter

import cut_player as cp

REPO = Path(__file__).resolve().parent.parent
ART = REPO / "art" / "characters_2d" / "player"
WEB = REPO / "public" / "art" / "flat" / "player"
WEB_H = 1440

# skin base colours (the source base is the golden orange); flat, warm, a little saturated like the cast
SKINS = {
    "fair": (252, 212, 176),
    "light": (246, 184, 128),
    # owner 2026-12-12: the drawn orange read as orange, not skin; golden is now a warm medium tan (#D9A066)
    "golden": (217, 160, 102),
    "tan": (214, 132, 74),
    "brown": (160, 92, 54),
    "deep": (106, 62, 42),
    # extras from the UI session's picker (2026-12-11), mid-tone RGB as given
    "porcelain": (244, 214, 192),
    "warm": (222, 166, 120),
    "ebony": (80, 50, 34),
}
# hair ramps: shadow, mid, highlight
HAIRS = {
    "black": [(22, 19, 20), (42, 37, 38), (86, 78, 78)],  # neutral: a blue-lilac lift read wrong in fades
    "dark_brown": None,  # original
    "brown": [(86, 48, 26), (140, 84, 44), (196, 132, 76)],
    "auburn": [(96, 30, 18), (166, 62, 30), (226, 116, 60)],
    "blonde": [(170, 118, 52), (230, 184, 96), (252, 228, 156)],
    "pink": [(170, 56, 122), (232, 112, 176), (252, 182, 218)],
    # extras from the UI session's picker (2026-12-11): ramp built round the given mid tone
    "ginger": None,
    "platinum": None,
    "silver": None,
    "blue": None,
    "mint": None,
}
EXTRA_MIDS = {"ginger": (205, 100, 40), "platinum": (232, 222, 200), "silver": (170, 170, 176),
              "blue": (90, 140, 230), "mint": (60, 200, 150)}


def ramp(mid):
    """Shadow at 55 % of the mid tone, highlight halfway to white: the same spread as the drawn ramps."""
    m = np.array(mid, float)
    return [tuple((m * 0.55).round().astype(int)), tuple(m.astype(int)), tuple((m + (255 - m) * 0.5).round().astype(int))]


for _k, _m in EXTRA_MIDS.items():
    HAIRS[_k] = ramp(_m)


def hsv(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx, mn = rgb.max(axis=-1), rgb.min(axis=-1)
    v = mx / 255
    s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    d = np.maximum(mx - mn, 1e-6)
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return h, s, v


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def box_sum(a, px):
    """Sum over a (2*px+1) square around each pixel (cumulative sums)."""
    c = np.pad(a.astype(float), ((px + 1, px), (px + 1, px))).cumsum(0).cumsum(1)
    H, W = a.shape
    k = 2 * px + 1
    return c[k:k + H, k:k + W] - c[:H, k:k + W] - c[k:k + H, :W] + c[:H, :W]


def round_grow(mask, px):
    """Roughly circular dilation (a square one cut straight steps into shading)."""
    if px <= 0:
        return mask.astype(bool)
    b = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(px / 1.64)))
    return (b > 255 * 0.05) | mask.astype(bool)


def grow(mask, px):
    """Square dilation by px: a box sum from cumulative sums (a PIL MaxFilter of 2*px+1 took minutes at 4K)."""
    if px <= 0:
        return mask.astype(bool)
    m = mask.astype(np.int32)
    c = np.pad(m, ((px + 1, px), (px + 1, px))).cumsum(0).cumsum(1)
    H, W = m.shape
    k = 2 * px + 1
    box = c[k:k + H, k:k + W] - c[:H, k:k + W] - c[k:k + H, :W] + c[:H, :W]
    return box > 0


def weights(rgba, head):
    rgb, a = rgba[..., :3], rgba[..., 3]
    h, s, v = hsv(rgb)
    warm = ((h < 45) | (h > 340)) & (a > 0)
    # skin: bright saturated orange; fades out towards the dark hair tones
    # hue 13..40 only: the coral wristband (hue ~10) and red details keep their colour; skin shadows reach hue 15
    # deep shadow (under the jaw, v down to 0.3) counts as skin only when strongly saturated (s > 0.7):
    # irises (s 0.62) and lash lines (v 0.26) stay as drawn
    dark_ok = np.maximum(smooth(v, 0.4, 0.55), smooth(v, 0.3, 0.4) * smooth(s, 0.68, 0.72))
    w_skin = warm * smooth(s, 0.35, 0.5) * dark_ok * smooth(h, 11.5, 13.5) * (1 - smooth(h, 40, 46))
    w_hair = np.zeros_like(w_skin)
    if head:
        # hair is dark and less saturated; saturated orange shadow (under the chin, s > 0.72) is skin
        dark = warm & (v < 0.6) & (s > 0.3) & ~((s > 0.72) & (v > 0.48))
        lab, comps = cp.components(dark)
        scale = (rgba.shape[0] / 4096) ** 2
        big = np.zeros(dark.shape, bool)
        for p in comps:
            if len(p) > 6000 * scale:  # hair masses; brows, irises and lash lines are far smaller
                big[p[:, 0], p[:, 1]] = True
        # brows keep their drawn dark colour whatever the hair colour (owner 2026-12-11); see brow_overlay
        white = grow((s < 0.2) & (v > 0.85) & (a > 0), 3)
        eyes = [p for p in comps if 1000 * scale < len(p) <= 6000 * scale and white[p[:, 0], p[:, 1]].mean() > 0.05]
        if eyes:
            eye_y = min(p[:, 0].mean() for p in eyes)
            # nape hair under the ear (owner 2026-12-11: stayed dark on light colours): dark shapes below the
            # eyes that touch the head's outline. Mouth, irises and lash lines sit inside the face.
            edge = grow(a == 0, 3)
            for p in comps:
                # hair-dark and dull (nape s ~0.5, v ~0.23); the saturated jaw shadow also touches the outline
                if (len(p) > 300 * scale and p[:, 0].mean() > eye_y and edge[p[:, 0], p[:, 1]].any()
                        and s[p[:, 0], p[:, 1]].mean() < 0.62 and v[p[:, 0], p[:, 1]].mean() < 0.32):
                    big[p[:, 0], p[:, 1]] = True
        region = grow(big, 4)
        w_hair = region * warm * (1 - w_skin) * smooth(1 - v, 0.15, 0.4) * (s > 0.2) * (1 - smooth(s, 0.74, 0.8) * smooth(v, 0.46, 0.5))
        w_hair = np.where(big, 1.0, w_hair)
        w_skin = w_skin * (1 - w_hair)
    return w_skin, w_hair


LUM = np.array([0.3, 0.59, 0.11])


def hsv_to_rgb(h, s, v):
    h = (h % 360) / 60
    c = v * s
    x = c * (1 - np.abs(h % 2 - 1))
    z = np.zeros_like(h)
    i = np.floor(h).astype(int) % 6
    r = np.choose(i, [c, x, z, z, x, c])
    g = np.choose(i, [x, c, c, x, z, z])
    b = np.choose(i, [z, z, x, c, c, x])
    m = v - c
    return np.stack([r + m, g + m, b + m], axis=-1) * 255


def skin_map(rgb, src, dst):
    """Each pixel keeps its hue shift, saturation ratio and value ratio against the source base, applied to
    the target base: greyish pixels (fade ends, soft edges) stay a greyed skin instead of a per-channel
    blue lift to lilac. Darker tones take their shadows as darker steps of their own hue instead, or the
    orange source shadow turns rust-red (QC 02176f6)."""
    src, dst = np.asarray(src, float), np.array(dst, float)
    h, s, v = hsv(rgb)
    sh, ss, sv = (x.item() for x in hsv(src[None, None, :]))
    dh, ds, dv = (x.item() for x in hsv(dst[None, None, :]))
    # saturation moves by twice the source's shift (not a ratio): pale tones keep warm, not grey, shadows
    # below the source saturation (stubble, soft edges) it scales instead: a shift greyed them on pale skins
    sat = np.where(s >= ss, ds + 2 * (s - ss), ds * s / max(ss, 1e-3))
    rel = hsv_to_rgb(dh + (h - sh), np.clip(sat, 0, 1), np.clip(dv * v / max(sv, 1e-3), 0, 1))
    L = (rgb @ LUM) / (src @ LUM)
    lum = dst * np.minimum(L, 1)[..., None]
    t = np.clip((1 - (dst @ LUM) / (src @ LUM)) * 1.6, 0, 1)
    out = np.where((L <= 1)[..., None], rel * (1 - t) + lum * t, rel)
    return np.clip(out, 0, 255)


def hair_map(rgb, lo, mid, hi, ramp, floor=None):
    lum = rgb @ np.array([0.3, 0.59, 0.11])
    ramp = np.array(ramp, float)
    t = np.clip((lum - lo) / (hi - lo), -0.3, 1.4)
    if floor is not None:
        fm, flum = floor
        t = np.where(fm, np.clip((flum - lo) / (hi - lo), -0.3, 1.4), t)
    if ramp[1] @ np.array([0.3, 0.59, 0.11]) > 170:
        # QC 5d5d04e: light colours (platinum, silver, blonde) took heavy grey streaks from the dark source.
        # Their darkest shade stays within ~35% of the base and keeps its tint; no extrapolation below it.
        ramp[0] = ramp[1] * 0.68
        t = np.maximum(t, 0)
    lo_part = ramp[0] + (ramp[1] - ramp[0]) * np.clip(t / 0.5, None, 1)[..., None]
    hi_part = ramp[1] + (ramp[2] - ramp[1]) * np.clip((t - 0.5) / 0.5, 0, None)[..., None]
    return np.clip(np.where((t < 0.5)[..., None], lo_part, hi_part), 0, 255)


def recolor(rgba, skin, hair, stats):
    """Only the pixels that change are computed (skin, hair, fade): far faster than the whole 4K canvas."""
    w_skin, w_hair = stats["w"]
    m = stats["fade"][0] if "fade" in stats else np.zeros_like(w_skin)
    act = ((w_skin > 0) if skin is not None else False) | ((w_hair > 0) if hair is not None else False) | (m > 0)
    out = rgba.copy()
    if not np.any(act):
        return paint_buttons(paint_brows(paint_lashes(paint_skin_fill(out, stats, skin), stats, skin), stats, skin), stats)
    rgb = rgba[..., :3][act].astype(float)
    ws, wh, mm = w_skin[act][:, None], w_hair[act][:, None], m[act][:, None]
    o = rgb.copy()
    if skin is not None:
        o = o * (1 - ws) + skin_map(rgb, stats["skin_src"], skin) * ws
    if hair is not None and w_hair.any():
        fl = (stats["hair_floor"][0][act], stats["hair_floor"][1][act]) if "hair_floor" in stats else None
        o = o * (1 - wh) + hair_map(rgb, *stats["hair_lum"], hair, floor=fl) * wh
    if "fade" in stats and (skin is not None or hair is not None):
        _, a, H = stats["fade"]
        h_part = hair_map(H[None, :], *stats["hair_lum"], hair)[0] if hair is not None else H
        s_part = np.array(skin, float) if skin is not None else stats["skin_src"]
        fade = h_part + a[act][:, None] * (s_part - h_part)
        o = o * (1 - mm) + fade * mm
    out[..., :3][act] = o.round().clip(0, 255).astype(np.uint8)
    return paint_buttons(paint_brows(paint_lashes(paint_skin_fill(out, stats, skin), stats, skin), stats, skin), stats)


def paint_skin_fill(out, stats, skin):
    """Forehead pixels that held the art's brow tips: plain skin at the shade of the skin around them."""
    m = stats.get("skin_fill")
    if m is None or not m.any():
        return out
    ring = grow(m, 6) & ~m & (stats["w"][0] > 0.95)
    if ring.any():
        out[..., :3][m] = np.median(out[..., :3][ring], axis=0).astype(out.dtype)
    elif skin is not None:
        out[..., :3][m] = np.array(skin, out.dtype)
    return out


def paint_lashes(out, stats, skin):
    """Lashes as dark as the brows on every tone: min(colour, 0.45 x skin), weighted by the drawn darkness."""
    d = stats.get("lashes")
    if d is None or skin is None:
        return out
    m = d > 0.02
    sk = np.array(skin, float)
    dark = np.minimum(out[..., :3][m].astype(float), np.minimum(sk * 0.45, [74, 42, 32]))
    o = out[..., :3][m].astype(float)
    out[..., :3][m] = (o * (1 - d[m][:, None]) + dark * d[m][:, None]).round().clip(0, 255).astype(out.dtype)
    return out


def paint_buttons(out, stats):
    """Buttons cream on every tone, with the drawn shading (and the dark thread dot) kept by lightness."""
    for m in stats.get("buttons", []):
        px = out[m][:, :3].astype(float)
        lum = px @ np.array([0.3, 0.59, 0.11])
        ref = np.percentile(lum, 75)
        out[..., :3][m] = np.clip(BUTTON[None] * (lum / max(ref, 1))[:, None], 0, 255).astype(out.dtype)
    for m in stats.get("button_holes", []):
        out[..., :3][grow(m, 1)] = np.array([92, 66, 52], out.dtype)  # thread, as drawn
    return out


def paint_brows(out, stats, skin=None):
    """Brows on top, but under the fringe: only where the head pixel is not hair (forced brows: always).
    Always clearly darker than the chosen skin, or they vanish on ebony and deep."""
    if not stats.get("brows"):
        return out
    al, col, force = stats["brows"]
    sk = np.array(skin if skin is not None else stats["skin_src"], float)
    col = np.minimum(col, sk * 0.45)
    al = np.maximum(al * (1 - np.clip(stats["w"][1] * 2, 0, 1)), force) * (out[..., 3] > 0)
    o = out[..., :3].astype(float)
    out = out.copy()
    out[..., :3] = (o * (1 - al[..., None]) + col * al[..., None]).round().clip(0, 255).astype(np.uint8)
    return out


def find_brows(rgba):
    """Brows and eyes of a head layer (4K): the right brow is a free dark shape above the eyes; the female left
    brow is drawn tucked under the fringe in every hairstyle (owner: "one eyebrow got cut off")."""
    # the face area only (4K rows 250..900, cols 400..1300): labelling the whole canvas took minutes a head
    k = rgba.shape[0] / 4096
    FY, FX = int(250 * k), int(400 * k)
    face = rgba[FY:int(900 * k), FX:int(1300 * k)]
    rgb, a = face[..., :3].astype(float), face[..., 3]
    h, s, v = hsv(rgb)
    warm = ((h < 45) | (h > 340)) & (a > 0)
    dark = warm & (v < 0.6) & (s > 0.3) & ~((s > 0.72) & (v > 0.48))
    _, comps = cp.components(dark)
    sc = (rgba.shape[0] / 4096) ** 2
    white = grow((s < 0.2) & (v > 0.85) & (a > 0), 3)
    eyes = [p for p in comps if 1000 * sc < len(p) <= 6000 * sc and white[p[:, 0], p[:, 1]].mean() > 0.05]
    if len(eyes) < 2:
        return None
    # the irises: the two biggest eye shapes (lash lines are smaller), left to right
    eyes = sorted(sorted(eyes, key=len)[-2:], key=lambda p: p[:, 1].mean())
    ey = min(p[:, 0].mean() for p in eyes)
    brows = [p for p in comps if 1000 * sc < len(p) <= 8000 * sc and white[p[:, 0], p[:, 1]].mean() < 0.02
             and p[:, 0].mean() < ey]
    # a brow joined to the hair by a thin link (the male right brow at the temple): cut the link by erosion
    # in a box above that eye, keep the brow-sized piece, grow it back inside the dark shape
    joined = []
    for e in eyes:
        if any(abs(p[:, 1].mean() - e[:, 1].mean()) < 120 * (rgba.shape[0] / 4096) for p in brows):
            continue
        ly, lx = e[:, 0].mean(), e[:, 1].mean()
        y0, y1, x0, x1 = int(ly - 190), int(ly - 40), int(lx - 110), int(lx + 110)
        box = dark[y0:y1, x0:x1]
        er = np.asarray(Image.fromarray((box * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(9))) > 0
        _, cc = cp.components(er)
        cand = [p for p in cc if 300 * sc < len(p) < 5000 * sc and p[:, 0].min() > 0 and p[:, 1].min() > 0
                and p[:, 1].max() < box.shape[1] - 1]
        if cand:
            p = max(cand, key=len)
            m = np.zeros(box.shape, bool); m[p[:, 0], p[:, 1]] = True
            m = (np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(11))) > 0) & box
            ys, xs = np.nonzero(m)
            joined.append(np.stack([ys + y0, xs + x0], axis=1))
    off = np.array([FY, FX])
    return [e + off for e in eyes], [p + off for p in brows], [j + off for j in joined]


_REF = {}
_FAR = {}


def _ref_brow(base, side="right"):
    """A complete brow of the reference head (hair_01), relative to that side's iris, and its colour.
    Male uses both sides (free + split); female only the free right one."""
    key = (base, side)
    if key not in _REF:
        f = next((ART / "hd" / "creator" / base).glob("hair_01_*.png"))
        ra = np.asarray(Image.open(f).convert("RGBA"))
        found = find_brows(ra)
        _REF[key] = None
        if found:
            eyes, brows, joined = found
            mid = np.mean([e[:, 1].mean() for e in eyes])
            pick = [p for p in brows + joined if (p[:, 1].mean() > mid) == (side == "right")]
            if pick:
                eye = eyes[-1] if side == "right" else eyes[0]
                c = np.array([eye[:, 0].mean(), eye[:, 1].mean()])
                col = np.median(ra[pick[0][:, 0], pick[0][:, 1], :3].astype(float), axis=0)
                _REF[key] = (0.0, 0.0, np.round(pick[0] - c).astype(int), col)
    return _REF[key]


def brow_overlay(rgba, base):
    """(alpha, rgb) to paint over the recoloured head: the drawn brows in their own dark colour, so they never
    follow the hair; on the female heads the left brow is the right one mirrored about the eyes."""
    found = find_brows(rgba)
    if not found:
        return None
    eyes, brows, joined = found
    ref_force = False
    if base == "male":
        # a side with no brow found (long wavy surfer: both join the hair) takes the reference brow
        mid = np.mean([e[:, 1].mean() for e in eyes])
        for side, eye in (("left", eyes[0]), ("right", eyes[-1])):
            if not any((p[:, 1].mean() > mid) == (side == "right") for p in brows + joined):
                ref = _ref_brow(base, side)
                if ref is not None:
                    pts = ref[2] + np.round([eye[:, 0].mean(), eye[:, 1].mean()]).astype(int)
                    joined = joined + [pts]
    if base == "female":
        joined = []  # the female left brow is tucked under the fringe: mirrored below instead
        right = [p for p in brows if p[:, 1].mean() > np.mean([e[:, 1].mean() for e in eyes])]
        if not right:
            # this style's right brow joins the hair (curtain bang): the brow of the reference style, placed by
            # the iris (all heads are registered by the eyes), painted dark even over the joined hair
            ref = _ref_brow(base)
            if ref is not None:
                dy, dx, rp_, ref_col = ref
                ri = eyes[-1]
                brows = brows + [rp_ + np.round([ri[:, 0].mean() + dy, ri[:, 1].mean() + dx]).astype(int)]
                ref_force = True
    H, W = rgba.shape[:2]
    alpha = np.zeros((H, W)); col = np.zeros((H, W, 3))
    force = np.zeros((H, W))  # joined brows are painted even where they counted as hair
    rgb = rgba[..., :3].astype(float)
    for p in brows + joined:
        is_joined = any(p is j for j in joined) or (ref_force and p is brows[-1])
        m = np.zeros((H, W), bool); m[p[:, 0], p[:, 1]] = True
        y0, y1, x0, x1 = p[:, 0].min() - 8, p[:, 0].max() + 9, p[:, 1].min() - 8, p[:, 1].max() + 9
        sub = Image.fromarray((m[y0:y1, x0:x1] * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
        al = np.asarray(sub) / 255.0
        if ref_force and p is brows[-1]:
            bc = ref_col
            patch = np.broadcast_to(bc, (y1 - y0, x1 - x0, 3)).copy()
        else:
            bc = np.median(rgb[p[:, 0], p[:, 1]], axis=0)
            patch = np.where(m[y0:y1, x0:x1, None], rgb[y0:y1, x0:x1], bc)
        alpha[y0:y1, x0:x1] = np.maximum(alpha[y0:y1, x0:x1], al)
        col[y0:y1, x0:x1] = np.where((al > 0)[..., None], patch, col[y0:y1, x0:x1])
        if is_joined:
            force[y0:y1, x0:x1] = np.maximum(force[y0:y1, x0:x1], al)
            if not ref_force:
                continue  # a male joined brow: its pair is drawn free
        if base == "female" and p[:, 1].mean() > np.mean([e[:, 1].mean() for e in eyes]):
            # mirror about the midpoint of the eyes, same height above its eye
            (le, re_) = eyes[0], eyes[-1]
            dx = p[:, 1].mean() - re_[:, 1].mean()
            cx = le[:, 1].mean() - dx
            dy = (le[:, 0].mean() - re_[:, 0].mean())
            # the far brow: 0.88 size; the fringe stays on top of it (QC 5d5d04e: forced over the fringe it read as
            # a sticker). The brow tip the artist drew out of the fringe is kept dark in analyse() instead.
            fal = np.asarray(Image.fromarray((al[:, ::-1] * 255).astype(np.uint8)).resize(
                (round(al.shape[1] * 0.88), round(al.shape[0] * 0.88)), Image.LANCZOS)) / 255.0
            fpa = np.broadcast_to(bc, fal.shape + (3,))
            nx0 = int(round(cx - fal.shape[1] / 2)); ny0 = int(round(y0 + dy + (al.shape[0] - fal.shape[0]) / 2))
            ys, xs = slice(ny0, ny0 + fal.shape[0]), slice(nx0, nx0 + fal.shape[1])
            alpha[ys, xs] = np.maximum(alpha[ys, xs], fal)
            col[ys, xs] = np.where((fal > 0)[..., None], fpa, col[ys, xs])
            far = np.zeros((H, W)); far[ys, xs] = fal
            _FAR[id(alpha)] = (far, force)
    return alpha, col, force


BUTTON = np.array([246, 232, 205.0])  # cream, as on golden and porcelain


def keep_buttons(rgba, w, st=None):
    """QC fd191af: the cream shorts button read as skin and went dark brown on ebony and deep. Small
    non-denim pieces closed inside the denim (button, rivets) keep their drawn colour on every tone."""
    rgb = rgba[..., :3].astype(float)
    denim = (rgb[..., 2] > rgb[..., 0] + 25) & (rgba[..., 3] > 200)
    ring = grow(denim, int(12 * rgba.shape[0] / 4096))
    cand = ring & ~denim & (rgba[..., 3] > 200)
    _, comps = cp.components(cand)
    sc = (rgba.shape[0] / 4096) ** 2
    for p in comps:
        hgt, wid = np.ptp(p[:, 0]) + 1, np.ptp(p[:, 1]) + 1
        # a button: a round piece, not a stitch line
        if not (300 * sc < len(p) < 6000 * sc and max(hgt, wid) < 1.6 * min(hgt, wid)):
            continue
        y0, y1, x0, x1 = p[:, 0].min() - 3, p[:, 0].max() + 4, p[:, 1].min() - 3, p[:, 1].max() + 4
        if y0 < 0 or x0 < 0:
            continue
        box = denim[y0:y1, x0:x1]
        edge = np.r_[box[0], box[-1], box[:, 0], box[:, -1]]
        if edge.mean() > 0.9:  # closed in by denim on all sides
            m = np.zeros(rgba.shape[:2], bool); m[p[:, 0], p[:, 1]] = True
            m = grow(m, 2)
            for k in range(len(w)):
                w[k][m] = 0
            if st is not None:
                # the thread hole in the middle is part of the button (it went skin colour)
                inner = np.zeros(rgba.shape[:2], bool); inner[p[:, 0], p[:, 1]] = True
                sub = inner[y0:y1, x0:x1]
                _, holes = cp.components(~sub)
                for hp in holes:
                    if hp[:, 0].min() > 0 and hp[:, 1].min() > 0 and hp[:, 0].max() < sub.shape[0] - 1 and hp[:, 1].max() < sub.shape[1] - 1:
                        sub[hp[:, 0], hp[:, 1]] = True
                        hole = np.zeros(rgba.shape[:2], bool); hole[hp[:, 0] + y0, hp[:, 1] + x0] = True
                        st.setdefault("button_holes", []).append(hole)
                        for k in range(len(w)):
                            w[k][grow(hole, 1)] = 0
                st.setdefault("buttons", []).append(m & ~denim & ~np.any(st.get("button_holes", [np.zeros_like(m)]), axis=0))
    return w


def protect_face_darks(rgba, st, hair_mid):
    """QC 5d5d04e (light hair on the bob): dark drawn lines that touch the fringe were taken as hair and went
    grey: the upper lash line, and the brow tip drawn peeking out of the fringe. They keep their drawn dark
    brown. The fringe's dark contour against the skin is marked so the hair map lifts it to the hair colour."""
    w_skin, w_hair = st["w"]
    rgb = rgba[..., :3].astype(float)
    lum = rgb @ np.array([0.3, 0.59, 0.11])
    k = rgba.shape[0] / 4096
    found = find_brows(rgba)
    keep = np.zeros(lum.shape, bool)
    ew = np.zeros(lum.shape, bool)
    if found:
        eyes = found[0]
        white = (rgb.min(-1) > 205) & (rgba[..., 3] > 200)
        iris = np.zeros(lum.shape, bool)
        for e in eyes:
            iris[e[:, 0], e[:, 1]] = True
        # the eye white is the white touching the iris (not light gaps in the hair near the eye)
        lab, comps = cp.components(white & grow(iris, int(70 * k)))
        ew = np.zeros(lum.shape, bool)
        ring = grow(iris, int(3 * k))
        for p in comps:
            if ring[p[:, 0], p[:, 1]].any():
                ew[p[:, 0], p[:, 1]] = True
        lash = round_grow(ew, int(16 * k)) & (lum < 0.8 * hair_mid)
        keep |= lash
    if st.get("brows") is not None and id(st["brows"][0]) in _FAR:
        farf, force = _FAR.pop(id(st["brows"][0]))
        far = farf > 0.05
        tip = grow(far, int(10 * k)) & (lum < 0.88 * hair_mid)
        # the drawn tip is a solid blob; the fringe's thin dark contour inside the box is not (opening by 3 px)
        r = max(1, int(3 * k))
        core = ~grow(~tip, r)
        keep |= grow(core, r + 1) & tip
        # how much of the far brow the art shows (over skin, or as a drawn tip). Mostly hidden by the fringe:
        # it is drawn on top after all (owner 2026-12-12, "missing an eyebrow"); mostly shown: hair stays on top
        shown = (far & ((w_hair < 0.5) | keep)).sum() / max(1, far.sum())
        if shown < 0.45:
            np.maximum(force, farf, out=force)
    # owner 2026-12-12: lashes stay the darkest, whatever the skin and hair (they vanished on ebony and deep).
    # The dark eye line round each eye white: darkness relative to the skin, painted after the recolour
    skl = st["skin_src"] @ np.array([0.3, 0.59, 0.11])
    lashd = np.clip((0.7 * skl - lum) / (0.7 * skl - 45), 0, 1) * (rgba[..., 3] > 0)
    st["lashes"] = (lashd * round_grow(ew, int(22 * k))) if found else None
    keep &= w_hair > 0
    if keep.any():
        keep = grow(keep, 1) & (w_hair > 0) & (lum < hair_mid)
        w_hair[keep] = 0
        w_skin[keep] = 0
    # the dark contour of the hair against the skin (hair-weighted, or left unweighted so it kept its dark
    # brown): pure hair, at the lightness of the hair just inside it
    dark_edge = lum < st["hair_lum"][0] + 0.5 * (hair_mid - st["hair_lum"][0])
    unw = (w_hair == 0) & (w_skin < 0.5) & (rgba[..., 3] > 0) & grow(w_hair > 0.95, max(1, int(3 * k)))
    # QC 3132e76: where a whole brow is drawn on top of the fringe, the artist's own brow tips beside it (dark,
    # on the fringe) left a torn edge and a grey rim. They become hair, at the local shade, under the drawn brow
    if st.get("brows") is not None:
        forced = st["brows"][2] > 0.05
        if forced.any():
            stray = round_grow(forced, int(30 * k)) & (lum < 0.88 * hair_mid) & (rgba[..., 3] > 0) & \
                ((w_hair > 0) | keep | ((w_hair == 0) & (w_skin < 0.5)))
            stray &= ~grow(ew, int(16 * k))  # never the lash line
            keep &= ~stray
            # QC b6f7aa5: tips lying on the forehead became crescents of hair colour round the brows. Only
            # the part touching the fringe (the lighter hair mass) is hair; the rest is forehead skin
            mass = (w_hair > 0.95) & ~stray & (lum >= 0.88 * hair_mid)
            on_fringe = stray & grow(mass, 1)
            on_skin = stray & ~on_fringe
            w_hair[on_fringe] = 1.0
            w_skin[on_fringe] = 0.0
            w_hair[on_skin] = 0.0
            w_skin[on_skin] = 0.0
            # with the tips' soft edges (half hair, half skin) that would stay as specks round the brow ends
            solid = ~grow(~mass, 1)
            st["skin_fill"] = round_grow(on_skin, max(2, int(4 * k))) & ~grow(solid, 1) & ~round_grow(ew, int(16 * k)) & \
                (rgba[..., 3] > 0)
            # QC d9ab9b4 polish (curtain): the artist's own brow, a little longer than the drawn one, left a thin
            # dark strip past its end, between the drawn brow and the forehead. A strip of hair too thin to be
            # fringe (gone after an opening), beside the drawn brow and against the skin, is forehead skin
            r = max(2, int(8 * k))
            hm = (w_hair > 0.5) & (st["brows"][2] < 0.5) & (rgba[..., 3] > 0)
            opened = round_grow(~round_grow(~hm, r), r) & hm
            sk_n = grow((w_skin > 0.95) | st["skin_fill"], max(1, int(3 * k)))
            thin = hm & ~opened & round_grow(forced, int(14 * k)) & ~grow(ew, int(16 * k))
            _, pcs = cp.components(thin)
            under = (st["brows"][2] > 0.9) & (w_hair > 0)
            bsrc = np.median(rgb[under], axis=0) if under.sum() > 50 else None
            fb = st["brows"][2] > 0.5
            above = np.zeros_like(fb)  # brow somewhere in the 30 px straight above: a strand under the brow
            for d in range(2, int(30 * k), 2):
                above[d:] |= fb[:-d]
            mass_n = grow(opened, 2)  # a thinned strand tip still joins its strand: that is hair
            for p in pcs:
                pr = p[:, 0], p[:, 1]
                if mass_n[pr].mean() > 0.05:
                    continue
                if bsrc is None or np.abs(np.median(rgb[pr], axis=0) - bsrc).max() > 12 or above[pr].mean() > 0.4:
                    continue
                if sk_n[pr].mean() > 0.55:
                    w_hair[p[:, 0], p[:, 1]] = 0.0
                    w_skin[p[:, 0], p[:, 1]] = 0.0
                    keep[p[:, 0], p[:, 1]] = False
                    on_fringe[p[:, 0], p[:, 1]] = False
                    st["skin_fill"][p[:, 0], p[:, 1]] = True
            stray = on_fringe
        else:
            stray = np.zeros(lum.shape, bool)
    else:
        stray = np.zeros(lum.shape, bool)
    edge = (((w_hair > 0) | unw) & grow(w_skin > 0.95, int(5 * k)) & dark_edge & ~keep) | stray
    # QC d9ab9b4 polish: the fringe just above a lash took the dark end of the ramp (a grey crescent on
    # platinum). There it takes the base hair colour
    near_lash_hair = (w_hair > 0.5) & round_grow(ew, int(42 * k)) & ~keep & (lum < hair_mid) if found else None
    if near_lash_hair is not None:
        edge |= near_lash_hair
    if st.get("skin_fill") is not None:
        edge &= ~st["skin_fill"]  # forehead pixels painted as skin stay skin
    w_hair[edge] = 1.0
    w_skin[edge] = 0.0
    # each edge pixel takes the lightness of the hair just inside it (a flat lift to the base colour left a
    # light halo next to shaded hair)
    inner = (w_hair > 0.95) & ~edge & (lum >= st["hair_lum"][0])
    rr = max(2, int(8 * k))
    num = box_sum(np.where(inner, lum, 0.0), rr)
    den = box_sum(inner.astype(float), rr)
    local = np.where(den > 0.5, num / np.maximum(den, 1e-6), hair_mid)
    if near_lash_hair is not None:
        local = np.where(near_lash_hair, hair_mid, local)  # the base colour: the local mean there takes in light bits
    st["hair_floor"] = (edge, local)


def analyse(rgba, head, base=""):
    w = weights(rgba, head)
    pre = {}
    if not head:
        w = keep_buttons(rgba, w, pre)
    rgb = rgba[..., :3].astype(float)
    core = w[0] > 0.95
    st = {**pre, "w": w, "skin_src": np.median(rgb[core], axis=0) if core.any() else np.array([248, 152, 72.0])}
    if head:
        st["brows"] = brow_overlay(rgba, base)
    if head and (w[1] > 0.95).any():
        lum = rgb[w[1] > 0.95] @ np.array([0.3, 0.59, 0.11])
        lo, mid, hi = np.percentile(lum, [5, 50, 95])
        st["hair_lum"] = (lo, mid, hi)
        protect_face_darks(rgba, st, mid)
        # fades (skin under stubble): one big patch lying between the hair and the skin colour; hair
        # highlights point the same way but are small. Kept as the source mix so it can be rebuilt from the
        # chosen skin and hair (QC 02176f6: a fade from the light end of the hair ramp read lilac).
        H = np.median(rgb[w[1] > 0.95], axis=0)
        S = st["skin_src"]
        proj = ((rgb - H) @ (S - H)) / ((S - H) @ (S - H))
        lab, comps = cp.components((w[1] > 0.5) & (proj > 0.3))
        scale = (rgba.shape[0] / 4096) ** 2
        fade = np.zeros(proj.shape, bool)
        for p in comps:
            if len(p) > 1200 * scale:
                fade[p[:, 0], p[:, 1]] = True
        m = np.zeros(proj.shape)
        if fade.any():
            region = grow(fade, int(40 * rgba.shape[0] / 4096)) & (rgba[..., 3] > 0)
            soft = np.asarray(Image.fromarray((region * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))) / 255.0
            # the whole fade gradient, from plain hair (keeps its texture) to plain skin (keeps its shading);
            # the greyish skin end must not go through the light-skin map, which lifts its blue to lilac
            m = soft * smooth(proj, 0.06, 0.22) * (1 - smooth(proj, 0.9, 1.0))
        # QC cdb258c + owner: the light end of a fade (stubble over skin, s ~0.6) was taken as skin and pale
        # skins strip its saturation to grey; and hair/skin edges (brows, hairline) went dark as half hair, half
        # skin. Both are rebuilt as the hair/skin mix: desaturated skin-side pixels near the hair, and the rim.
        h_, s_, v_ = hsv(rgb)
        near_hair = grow(w[1] > 0.95, int(160 * rgba.shape[0] / 4096))
        stubble = near_hair & (w[0] > 0) & (s_ < 0.66) & (v_ < 0.9) & (proj > 0.15) & (proj < 0.95)
        stubble = np.asarray(Image.fromarray((stubble * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))) / 255.0
        rim = grow(w[1] > 0.95, 5) & ~(w[1] > 0.95) & (w[0] < 0.98) & (rgba[..., 3] > 0) & (proj > 0) & (proj < 1)
        # QC 5d5d04e: skin-weighted anti-aliasing pixels against the fringe (half hair) went to a dark grey rim
        rim |= grow(w[1] > 0.95, 3) & (w[0] >= 0.98) & (proj > 0.04) & (proj < 0.9) & (rgba[..., 3] > 0)
        m = np.maximum(m, np.maximum(stubble * smooth(proj, 0.1, 0.2), rim.astype(float)))
        if m.any():
            st["fade"] = (m, np.clip(proj, 0, 1), H)
    else:
        st["w"] = (w[0], np.zeros_like(w[1]))
    return st


# ---- neck seam (QC via the UI session, 2026-12-11): the head layer's neck and the build's neck met with
# different widths and no overlap, so a square notch showed (worst on dark skin). Each build gets a neck
# bridge tapering from the head's neck width (at TOP) to its own neck (at BOT), and the head's neck skin
# fades out over FADE so the bridge shows through. Rows are 4K-master rows. Hair over the neck is kept.
# Female (QC cdb258c): the hair-sheet neck sits ~40 px right of the builds' necks, so a taper to the build's
# neck stepped on both sides. The female bridge runs straight from the head's neck to the widest row of the
# build's own shoulder flare ("flare"), meeting the drawn outline there.
NECK = {"female": {"top": 930, "fade": (935, 972), "bot": 1000, "flare": (990, 1045)},
        "male": {"top": 820, "fade": (828, 868), "bot": 900}}


def skin_cols(rgba, y, x0=600, x1=1150):
    h, s, v = hsv(rgba[y:y + 1, x0:x1, :3].astype(float))
    sk = (rgba[y, x0:x1, 3] > 128) & (s[0] > 0.4) & (v[0] > 0.3) & (h[0] > 10) & (h[0] < 40)
    xs = np.nonzero(sk)[0] + x0
    return (int(xs.min()), int(xs.max())) if len(xs) else None


def head_neck_edges(base):
    heads = sorted((ART / "hd" / "creator" / base).glob("hair_*.png"))
    edges = [skin_cols(np.asarray(Image.open(f).convert("RGBA")), NECK[base]["top"]) for f in heads]
    # only heads whose neck shows at this row: where hair hangs beside the neck its brown passes the skin
    # test and the span runs out to the hair (> 300 px wide)
    edges = [e for e in edges if e and e[1] - e[0] < 300]
    return int(np.median([e[0] for e in edges])), int(np.median([e[1] for e in edges]))


def neck_fix_head(rgba, base):
    n = NECK[base]
    out = rgba.copy()
    w_skin, w_hair = weights(rgba, head=True)
    a0, a1 = n["fade"]
    ys = np.arange(rgba.shape[0])[:, None].astype(float)
    keep = np.clip((a1 - ys) / (a1 - a0), 0, 1)  # 1 above the fade, 0 below it
    neck = np.clip(w_skin * 1.5, 0, 1) * (1 - w_hair) * (ys > a0 - 1)
    out[..., 3] = (rgba[..., 3] * (1 - neck * (1 - keep))).round().astype(np.uint8)
    return out


def flare_row(rgba, lo, hi):
    """The widest skin row of the build's neck-to-shoulder flare: (row, (left, right))."""
    best = None
    for y in range(lo, hi):
        e = skin_cols(rgba, y)
        if e and (best is None or e[1] - e[0] > best[1][1] - best[1][0]):
            best = (y, e)
    return best


def neck_fix_build(rgba, base, head_edges):
    """Neck bridge in flat neck colour: from the head's neck span at TOP to the build's own span at BOT,
    painted over the build's leftover chin scoop and its old chin-shadow strokes (shirt pixels are kept).
    Male: smoothstep taper to the build's neck at BOT. Female: straight lines to the widest flare row."""
    n = NECK[base]
    out = rgba.astype(float).copy()
    if "flare" in n:
        bot, (bl, br) = flare_row(rgba, *n["flare"])
        xf, straight = 8, True
    else:
        bot = n["bot"]
        bl, br = skin_cols(rgba, bot) or head_edges
        xf, straight = 25, False
    h, s, v = hsv(rgba[..., :3].astype(float))
    skin = (rgba[..., 3] > 200) & (s > 0.4) & (v > 0.6) & (h > 13) & (h < 40)
    lit = skin[bot:bot + 40]
    col = np.median(rgba[bot:bot + 40][lit][:, :3].astype(float), axis=0)
    shirt = (rgba[..., 3] > 128) & ~skin & (v > 0.85) & (s < 0.25)
    X = np.arange(rgba.shape[1])
    orig = rgba.astype(float)
    for y in range(n["top"], bot + xf):
        t = min((y - n["top"]) / (bot - n["top"]), 1)
        if not straight:
            t = t * t * (3 - 2 * t)
        e = skin_cols(rgba, y) if (y > bot and not straight) else None
        L = head_edges[0] + (bl - head_edges[0]) * t if not e else e[0]
        R = head_edges[1] + (br - head_edges[1]) * t if not e else e[1]
        cover = np.clip(np.minimum(X - L + 0.5, R - X + 0.5), 0, 1)
        cover[shirt[y]] = 0
        a = out[y, :, 3] / 255
        # inside the span: flat neck colour over the old neck; outside (in the neck columns): cleared
        out[y, :, :3] = out[y, :, :3] * (1 - cover[:, None]) + col * cover[:, None]
        band = (X > 600) & (X < 1150) & ~shirt[y]
        out[y, :, 3] = np.where(band, cover * 255, np.maximum(a, cover) * 255)
        # cross-fade into the build's own neck over the last rows, so no line or step shows at the join
        k = np.clip((y - (bot - xf)) / (2 * xf), 0, 1)
        k = k * k * (3 - 2 * k)
        out[y] = out[y] * (1 - k) + orig[y] * k
    # pale specks left at the shoulder joins (QC cdb258c): small pale bits cut off from the tee
    y0, y1 = n["top"], bot + xf + 30
    reg = out[y0:y1, 600:1150]
    # QC fd191af polish (female ebony/deep: a pale line and a pink tick at the right neck/tee join):
    # 1. the cross-fade rows were part see-through (the old neck outline's alpha): solid where it is neck
    j0, j1 = bot - xf - y0, min(reg.shape[0], bot + xf + 4 - y0)
    band = reg[j0:j1]
    neckish = (band[..., 3] > 120) & (band[..., 0] > band[..., 2] + 60)  # warm skin, not tee or key
    band[..., 3] = np.where(neckish, 255, band[..., 3])
    # 1a. the neck's left edge is a straight line down to the collar; where the old collar steps it inward
    # (a pale notch, QC 7dca8c5 slim), the line is carried on and the gap painted neck
    nk_all = (reg[..., 3] > 120) & (reg[..., 0] > reg[..., 2] + 60)
    rows = range(max(0, j0 - 18), min(reg.shape[0], j1 + 10))
    first = {r: np.nonzero(nk_all[r])[0].min() for r in rows if nk_all[r].any()}
    fit = [r for r in range(j0 - 18, j0 - 4) if r in first]
    if len(fit) >= 5:
        k_, b_ = np.polyfit(fit, [first[r] for r in fit], 1)
        nc_ = np.median(reg[fit[-1], first[fit[-1]] + 4:first[fit[-1]] + 20, :3], axis=0)
        for r in rows:
            if r not in first or r <= fit[-1]:
                continue
            e = int(round(k_ * r + b_))
            if first[r] <= e + 1:
                if r > j0 + 4:
                    break  # back on the line (or the shoulder flare): done
                continue
            gap = slice(max(0, e), first[r])
            palep = reg[r, gap, :3].min(-1) > 150
            reg[r, gap, :3] = np.where(palep[:, None], nc_, reg[r, gap, :3])
            reg[r, gap, 3] = np.where(palep, 255, reg[r, gap, 3])
    # 1c. opaque bluish white round the collar corners is the source's background, not tee (tee is warm):
    # clear it
    zb = reg[max(0, j0 - 20):min(reg.shape[0], j1 + 30)]
    bg_ = (zb[..., :3].min(-1) > 238) & (zb[..., 2] >= zb[..., 1]) & (zb[..., 2] >= zb[..., 0] - 3) & (zb[..., 3] > 0)
    zb[..., 3] = np.where(bg_, 0, zb[..., 3])
    # 1b. a pale bit of the old collar inside the neck's span on a row (a notch at the collar corner,
    # QC 7dca8c5 left side): neck colour
    for r in range(band.shape[0]):
        cols = np.nonzero(neckish[r])[0]
        if len(cols) < 2:
            continue
        seg = band[r, cols.min():cols.max() + 1]
        gap = ~neckish[r, cols.min():cols.max() + 1]
        if gap.any() and gap.sum() < 0.3 * len(gap):
            seg[gap, :3] = np.median(seg[~gap, :3], axis=0)
            seg[gap, 3] = 255
    # 2. half-tee, half-skin pixels at the join (pinkish): the tee colour
    tee_rows = reg[min(reg.shape[0] - 1, j1 + 20):min(reg.shape[0], j1 + 40)]
    teem = (tee_rows[..., :3].min(axis=2) > 200) & (tee_rows[..., 3] > 250)
    if teem.any():
        tee = np.median(tee_rows[..., :3][teem], axis=0)
        # right side only (QC 7dca8c5: on the left the rule cut a tee-coloured notch into the neck edge)
        nc = np.nonzero(neckish.any(0))[0]
        right = np.zeros(reg.shape[1], bool)
        if len(nc):
            right[(nc.min() + nc.max()) // 2:] = True
        z = reg[max(0, j0 - 6):j1 + 12]
        mid = right[None, :] & (z[..., 0] > 230) & (z[..., 2] > 120) & (z[..., 2] < 200) & (z[..., 3] > 0) & \
            (z[..., 1] > 175)  # between skin (b ~80) and tee (b ~220)
        # and the pinker tee shading that ends in a point at the neck edge (the tick itself)
        zz = reg[max(0, j0 - 6):min(reg.shape[0], j1 + 30), :]
        pinkt = right[None, :] & (zz[..., 0] > 238) & (zz[..., 1] > 180) & (zz[..., 1] < tee[1] - 8) & (zz[..., 2] > 140) & (zz[..., 3] > 0)
        zz[..., :3] = np.where(pinkt[..., None], tee, zz[..., :3])
        z[..., :3] = np.where(mid[..., None], tee, z[..., :3])
        z[..., 3] = np.where(mid, np.maximum(z[..., 3], 200), z[..., 3])
    pale = (reg[..., :3].min(axis=2) > 170) & (reg[..., 3] > 20)
    _, parts = cp.components(pale)
    for p in parts:
        if len(p) < 400:
            reg[p[:, 0], p[:, 1], 3] = 0
    return out.round().clip(0, 255).astype(np.uint8)


def write(img, rel, base):
    """Only the game file is stored: every variant is rebuilt exactly from the 4K master by this tool,
    so 4K PNG copies of 768 variants would add gigabytes and nothing new."""
    hd = Image.fromarray(img)
    w = round(hd.width * WEB_H / hd.height)
    webp = WEB / base / "creator" / Path(str(rel).replace("tones/", "")).with_suffix(".webp")
    if webp.exists() and "--force" not in sys.argv:
        return
    webp.parent.mkdir(parents=True, exist_ok=True)
    hd.resize((w, WEB_H), Image.LANCZOS).save(webp, quality=90, method=4)


def layers(base):
    return json.loads((ART / "creator" / base / "layout.json").read_text())


def _job(job):
    kind, base, f, edges = job
    if kind in ("build", "base"):
        rgba = np.asarray(Image.open(f).convert("RGBA"))
        if kind == "build":  # swim bases (base_*.png) get their neck in make_swim_base.py
            rgba = neck_fix_build(rgba, base, edges)
        st = analyse(rgba, head=False)
        for sk, col in SKINS.items():
            write(recolor(rgba, col, None, st), Path("tones") / sk / f.name, base)
    else:
        rgba = neck_fix_head(np.asarray(Image.open(f).convert("RGBA")), base)
        st = analyse(rgba, head=True, base=base)
        for sk, col in SKINS.items():
            for hc, ramp in HAIRS.items():
                write(recolor(rgba, col, ramp, st), Path("tones") / sk / hc / f.name, base)
    return f"{base} {f.name}"


def run_all(bases=("female", "male"), workers=5):
    from multiprocessing import Pool
    jobs = []
    for base in bases:
        src = ART / "hd" / "creator" / base
        edges = head_neck_edges(base)
        jobs += [("build", base, f, edges) for f in sorted(src.glob("build_*.png"))]
        jobs += [("base", base, f, edges) for f in sorted(src.glob("base_*.png"))]
        jobs += [("hair", base, f, edges) for f in sorted(src.glob("hair_*.png"))]
    with Pool(workers) as pool:
        for done in pool.imap_unordered(_job, jobs):
            print(done, flush=True)
    for base in bases:
        write_layers_json(base)


def write_layers_json(base):
    lj = WEB / base / "creator" / "layers.json"
    d = json.loads(lj.read_text())
    d["skins"] = list(SKINS)
    d["hairColours"] = list(HAIRS)
    d["defaultSkin"], d["defaultHairColour"] = "golden", "dark_brown"
    d["pattern"] = {
        "build": f"/art/flat/player/{base}/creator/<skin>/build_<build>.webp",
        "swimBase": f"/art/flat/player/{base}/creator/<skin>/base_<build>.webp",
        "hair": f"/art/flat/player/{base}/creator/<skin>/<hairColour>/hair_<NN>_<style>.webp",
    }
    lj.write_text(json.dumps(d, indent=1))


def check_board(out):
    """One row per skin tone (athletic + first 3 styles), one row per hair colour, both bases."""
    tiles = []
    for base, styles in (("female", ["hair_01", "hair_04", "hair_08"]), ("male", ["hair_01", "hair_04", "hair_07"])):
        src = ART / "hd" / "creator" / base
        build = np.asarray(Image.open(src / "build_athletic.png").convert("RGBA"))
        bst = analyse(build, head=False)
        heads = []
        for s in styles:
            f = next(src.glob(s + "_*.png"))
            rgba = np.asarray(Image.open(f).convert("RGBA"))
            heads.append((rgba, analyse(rgba, head=True, base=base)))
        for i, (sk, col) in enumerate(SKINS.items()):
            hc = list(HAIRS)[i]
            hrgba, hst = heads[i % len(heads)]
            im = Image.fromarray(recolor(build, col, None, bst))
            im.alpha_composite(Image.fromarray(recolor(hrgba, col, HAIRS[hc], hst)))
            tiles.append(im.crop((0, 0, im.width, int(im.height * 0.55))).resize((424, int(424 * im.height * 0.55 / im.width))))
    W = 6 * 424
    H = tiles[0].height
    B = Image.new("RGBA", (W, 2 * H), (246, 243, 252, 255))
    for i, t in enumerate(tiles):
        B.alpha_composite(t, ((i % 6) * 424, (i // 6) * H))
    B.save(out)


if __name__ == "__main__":
    if "--board" in sys.argv:
        check_board(sys.argv[-1])
    else:
        run_all()
