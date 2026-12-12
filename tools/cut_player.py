"""Cut the player-creator sheets (flat 2D, plain light lilac background) into transparent HD layers.

Run: python3 tools/cut_player.py
Reads art/characters_2d/player/drafts/<sheet>.png (1536x1024 as generated) and
art/characters_2d/player/hd_raw/<sheet>.png (Real-ESRGAN realesrgan-x4plus-anime 4x, not committed).
Writes, in art/characters_2d/player/:
  hd/...                      4x masters (not committed)
  female.png, male.png        default full body, 2048 tall
  moods/<base>_<mood>.png     happy / think / cheer busts, 2048 tall
  creator/<base>/build_<b>.png         full body per build, on a shared canvas (head at the same spot)
  creator/<base>/hair_NN_<style>.png   head + hair per style, registered to the build head by face matching
  creator/<base>/layout.json           canvas size, neck line, draw order

Why no green key: the sheets were QC-passed on lilac, and every white in them (tee, sneakers, eyes)
is warm (red > blue) while the lilac is cool (blue > red), so the background separates cleanly by
colour distance plus that warm/cool test. Enclosed lilac pockets (between arm and body) are removed too.

Creator stacking (back to front): build (head removed above the neck line) -> hair layer (face, hair,
neck down to the neck line, plus hair that falls below it). The hair layer replaces the whole head,
so the build's own ponytail never peeks out. Busts and the default full body keep their own head.
"""
import json
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

Image.MAX_IMAGE_PIXELS = None
ROOT = Path(__file__).resolve().parent.parent / "art" / "characters_2d" / "player"
S = 4  # HD scale
GAME_H = 2048

HAIR = {
    "female": ["low_ponytail", "sleek_bob", "long_waves", "curly_afro", "box_braids",
               "pixie", "space_buns", "curtain_bang_shag", "side_braid", "short_coils_fade"],
    "male": ["textured_short", "buzz", "curly_top_fade", "shoulder_locs", "man_bun",
             "side_part", "afro", "slicked_back", "long_wavy_surfer", "mohawk_lite"],
}
BUILDS = {"female": ["slim", "athletic", "curvy", "plus"], "male": ["slim", "athletic", "broad", "plus"]}
SHEETS = {
    "female": dict(pose="player_female_v2", builds="builds_female_v2", hair="hair_female_v1",
                   face_hair=(140, 160, 290, 290), face_build=(530, 120, 650, 240), neck=240,
                   eyes_hair=((172.4, 218.2), (227.9, 216.0)), eyes_build=((568.1, 162.8), (612.5, 162.4))),
    "male": dict(pose="player_male_v2", builds="builds_male_v3", hair="hair_male_v1a",
                 face_hair=(135, 140, 265, 280), face_build=(530, 100, 640, 215), neck=215,
                 eyes_hair=((163.7, 189.4), (223.1, 190.7)), eyes_build=((566.7, 131.2), (608.0, 129.9))),
}
# creator canvas width (small px); the matched face box sits at x=HEAD_X. Widened 384 -> 424, +20 a side
# (QC 2026-12-11: the plus build's thumb was cut flat by the canvas edge)
PAD = 20
CANVAS_W, HEAD_X = 384 + 2 * PAD, 150 + PAD


def flood(near, seeds_from_edges=True):
    h, w = near.shape
    out = np.zeros((h, w), bool)
    q = deque()
    for y in range(h):
        for x in (0, w - 1):
            if near[y, x] and not out[y, x]:
                out[y, x] = True; q.append((y, x))
    for x in range(w):
        for y in (0, h - 1):
            if near[y, x] and not out[y, x]:
                out[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < h and 0 <= nx < w and near[ny, nx] and not out[ny, nx]:
                out[ny, nx] = True; q.append((ny, nx))
    return out


def components(m, min_size=1):
    h, w = m.shape
    lab = np.zeros((h, w), np.int32)
    comps = []
    ys, xs = np.nonzero(m)
    for y0, x0 in zip(ys, xs):
        if lab[y0, x0]:
            continue
        n = len(comps) + 1
        q = deque([(y0, x0)]); lab[y0, x0] = n; pts = []
        while q:
            y, x = q.popleft(); pts.append((y, x))
            for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= ny < h and 0 <= nx < w and m[ny, nx] and not lab[ny, nx]:
                    lab[ny, nx] = n; q.append((ny, nx))
        comps.append(np.array(pts))
    return lab, comps


def bg_distance(a, key):
    """Colour distance from the lilac key, with warm whites pushed far away."""
    d = np.abs(a - key).max(axis=2)
    warm = np.maximum(0, (key[2] - key[0]) - (a[..., 2] - a[..., 0]))  # how much warmer than the key
    return d + 2 * warm


def cut_sheet(stem, keep_warm=False, pocket_tol=None, wedges=True, tight=True, pocket_min=40):
    """Return (small RGB, small mask 0..255, HD RGBA float) for a sheet.
    keep_warm: never take warm pale shapes (r - b > 15, e.g. a shell lobe) as halo slivers (props sheets).
    pocket_tol: if set, an enclosed pocket is background only when its mean colour is within this of the key,
    at any size (props: a rope loop is keyed out, a pale lilac crystal facet stays).
    wedges: the character halo-wedge rule (cool pale patches by the outline); off for props, where pale
    cool art (crystal facets) sits by the outline.
    tight: the extra tight edge blur that keeps finger gaps open; off for props (it brings back 4 px steps on
    long diagonal edges).
    pocket_min: smallest enclosed near-key pocket keyed out (default 40 px). The builds sheets use 5: the relaxed
    hands (2026-12-11) close small thumb gaps, and the head (eye whites) is cut away from builds anyway."""
    tight_on = tight
    small = np.asarray(Image.open(ROOT / "drafts" / f"{stem}.png").convert("RGB")).astype(int)
    key = np.median(np.array([small[3, 3], small[3, -4], small[-4, 3], small[-4, -4]]), axis=0)
    d = bg_distance(small, key)
    near = d < 28
    # gap tips are lighter than the lilac and near-neutral (r - b < 8); tees (24) and sneakers (13) are warmer.
    # Only reachable from the outside, so enclosed eye whites and teeth are never touched.
    light_neutral = (small.min(axis=2) > 236) & ((small[..., 0] - small[..., 2]) < 8)
    bg = flood(near)
    # only small light patches touching the background are gap tips; big ones (a sigh puff, a tee) are art
    touch = np.asarray(Image.fromarray((bg * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
    _, tips = components(light_neutral & ~bg)
    for p in tips:
        if len(p) < 150 and touch[p[:, 0], p[:, 1]].any():
            bg[p[:, 0], p[:, 1]] = True
    _, pockets = components(near & ~bg)
    for p in pockets:
        if pocket_tol is not None:
            # at least 5 px: a 1 px speck of near-key colour on pale art must not start the sliver rule
            if len(p) >= 5 and np.abs(small[p[:, 0], p[:, 1]].mean(axis=0) - key).max() < pocket_tol:
                bg[p[:, 0], p[:, 1]] = True
                # and its 1 px pale rim (blend of the key and the art), or the upscale paints it as a white rim
                one = np.zeros(bg.shape, bool); one[p[:, 0], p[:, 1]] = True
                rim = (np.asarray(Image.fromarray((one * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0) & ~one
                bg |= rim & (small.min(axis=2) > 180)
        elif len(p) > pocket_min:
            bg[p[:, 0], p[:, 1]] = True
    # white halo slivers touching the background (not the tee, sneakers, eyes or pearl earrings:
    # those are big, or round, or not on the outline) become background
    near_bg = np.asarray(Image.fromarray((bg * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
    _, whites = components((small.min(axis=2) > 190) & ~bg)
    for p in whites:
        hh, ww = np.ptp(p[:, 0]) + 1, np.ptp(p[:, 1]) + 1
        thin = min(hh, ww) <= 4 or len(p) / (hh * ww) < 0.45
        warm = keep_warm and (small[p[:, 0], p[:, 1], 0] - small[p[:, 0], p[:, 1], 2]).mean() > 15
        if len(p) < 200 and thin and not warm and near_bg[p[:, 0], p[:, 1]].any():
            bg[p[:, 0], p[:, 1]] = True
    # halo wedges in inward corners (QC 2026-12-11): a small pale, cool or neutral patch whose border is more
    # than a third background is halo. Eyes, teeth and buckles are mostly surrounded by art; tees, sneakers
    # and pearls are warm (r > g > b), so they are never candidates.
    r_, g_, b_ = small[..., 0], small[..., 1], small[..., 2]
    coolpale = (small.min(axis=2) > 200) & ((g_ >= r_ - 2) | (b_ >= r_ - 2)) & ~bg
    _, patches = components(coolpale) if wedges else (None, [])
    for p in patches:
        if len(p) >= 300:
            continue
        blob = np.zeros(bg.shape, bool); blob[p[:, 0], p[:, 1]] = True
        y0, y1, x0, x1 = max(p[:, 0].min() - 2, 0), p[:, 0].max() + 3, max(p[:, 1].min() - 2, 0), p[:, 1].max() + 3
        sub = blob[y0:y1, x0:x1]
        ring = (np.asarray(Image.fromarray((sub * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0) & ~sub
        if ring.any() and bg[y0:y1, x0:x1][ring].mean() > 0.33:
            bg[p[:, 0], p[:, 1]] = True
    mask = Image.fromarray(np.where(bg, 0, 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))
    # thin light slivers along the outline (a halo already in the generated image): open the mask
    mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    m = np.asarray(mask) > 127
    # smoothing may drop specks but must never turn keyed background back into art: the median filled the
    # narrow tips of finger and arm gaps, which Real-ESRGAN then painted near-white (QC "pale wedges")
    m &= ~bg
    _, bits = components(m)
    for p in bits:
        if len(p) < 40:
            m[p[:, 0], p[:, 1]] = False
    mask = Image.fromarray((m * 255).astype(np.uint8))

    hd_img = Image.open(ROOT / "hd_raw" / f"{stem}.png").convert("RGB")
    W, H = hd_img.size
    up = np.asarray(mask.resize((W, H), Image.BILINEAR)).astype(float) / 255
    hd = np.asarray(hd_img).astype(float)
    # smooth edge: blur the upscaled mask and sharpen it back (no 4 px stair steps)
    blur = np.asarray(Image.fromarray((up * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))).astype(float) / 255
    alpha = np.clip((blur - 0.5) * 3.0 + 0.5, 0, 1)
    # the wide blur closes the narrow tips of finger and arm gaps, leaving the light gap pixels solid
    # (QC "pale wedges"); a tight blur keeps those gaps open
    tight = np.asarray(Image.fromarray((up * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(float) / 255
    if tight_on:
        alpha = np.minimum(alpha, np.clip((tight - 0.5) * 3.0 + 0.5, 0, 1))
    # edge colour from the inside: Real-ESRGAN leaves a light halo next to the background,
    # so edge pixels take the colour of the solid pixels just inside the shape
    inside = np.asarray(Image.fromarray(((alpha >= 0.999) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(9))) > 0
    def box(x, r, axis):
        c = np.cumsum(np.pad(x, [(r + 1, r) if a == axis else (0, 0) for a in range(2)], mode="edge"), axis=axis)
        return (np.take(c, range(2 * r + 1, c.shape[axis]), axis=axis) - np.take(c, range(0, c.shape[axis] - 2 * r - 1), axis=axis)) / (2 * r + 1)
    def gblur(x, r=4):  # three box passes ~ gaussian
        for _ in range(3):
            x = box(box(x, r, 0), r, 1)
        return x
    w = gblur(inside.astype(float))
    ext = np.stack([gblur(hd[..., c] * inside) for c in range(3)], axis=2) / np.maximum(w, 1e-4)[..., None]
    edge = (alpha > 0) & ~inside & (w > 1e-3)
    hd = np.where(edge[..., None], ext, hd)
    return small, np.asarray(mask), np.dstack([hd, alpha * 255])


def clear_crevice_halo(rgba):
    """Pale halo wedges left in narrow inward corners go transparent (QC 2026-12-11).
    Only pixels that are (1) in a crevice zone (shape closed by ~8 game px, minus the shape, grown ~3),
    (2) pale and cool or neutral (g or b at least r - 2: the halo; sneakers and tees are warm, r > g > b), and
    (3) reached from the transparent background within 14 HD px through such pixels.
    Enclosed whites (eyes, teeth, laces) are never reached, so they cannot become holes."""
    rgb = rgba[..., :3]
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    pale = (rgb.min(axis=2) > 200) & ((g >= r - 2) | (b >= r - 2))
    base = (rgba[..., 3] > 128) & ~pale
    G = 4
    h, w = base.shape[0] // G, base.shape[1] // G
    gr = base[: h * G, : w * G].reshape(h, G, w, G).mean(axis=(1, 3)) > 0.5
    gi = Image.fromarray((gr * 255).astype(np.uint8))
    closed = np.asarray(gi.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9))) > 0
    zone = Image.fromarray(((closed & ~gr) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))
    zone = np.asarray(zone.resize((w * G, h * G), Image.NEAREST)) > 0
    full = np.zeros(base.shape, bool); full[: h * G, : w * G] = zone
    cand = full & pale & (rgba[..., 3] > 0)
    if not cand.any():
        return
    ys, xs = np.nonzero(cand)
    y0, y1 = max(0, ys.min() - 20), ys.max() + 21
    x0, x1 = max(0, xs.min() - 20), xs.max() + 21
    c = cand[y0:y1, x0:x1].copy()
    # wedges are small: a pale area bigger than ~400 HD px (a buckle, a sneaker toe, a collar) is art, not halo
    # size is measured on any light pixel (any hue), so shaded edges of a white buckle or sneaker count with it
    pale_sub = (rgb[y0:y1, x0:x1].min(axis=2) > 190) & (rgba[y0:y1, x0:x1, 3] > 128)
    seen = np.zeros_like(c)
    bigmask = np.zeros_like(c)
    H_, W_ = c.shape
    for sy, sx in zip(*np.nonzero(c)):
        if seen[sy, sx]:
            continue
        q = deque([(sy, sx)]); seen[sy, sx] = True; pts = []; big = False
        while q:  # the whole pale area this candidate belongs to, stopping once it is clearly art-sized
            y, x = q.popleft(); pts.append((y, x))
            if len(pts) > 400:
                big = True; break
            for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= ny < H_ and 0 <= nx < W_ and (pale_sub[ny, nx] or c[ny, nx]) and not seen[ny, nx]:
                    seen[ny, nx] = True; q.append((ny, nx))
        if big:
            # drop every candidate in this area: grow over the pale area without a cap
            q = deque(pts + list(q))
            while q:
                y, x = q.popleft(); c[y, x] = False; bigmask[y, x] = True
                for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                    if 0 <= ny < H_ and 0 <= nx < W_ and (pale_sub[ny, nx] or c[ny, nx]) and not seen[ny, nx]:
                        seen[ny, nx] = True; q.append((ny, nx))
    if bigmask.any():  # and its shaded border
        c &= ~(np.asarray(Image.fromarray((bigmask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(13))) > 0)
    reach = rgba[y0:y1, x0:x1, 3] < 128  # transparent background (outside and gaps)
    seeds = reach.copy()
    for _ in range(14):  # grow from the background into pale crevice pixels only
        grown = np.asarray(Image.fromarray((reach * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
        new = grown & c & ~reach
        if not new.any():
            break
        reach |= new
    cut = reach & ~seeds
    if not cut.any():
        return
    soft = np.asarray(Image.fromarray((cut * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))).astype(float) / 255
    soft = np.maximum(soft, cut.astype(float)) * (np.asarray(Image.fromarray((cut * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0)
    rgba[y0:y1, x0:x1, 3] *= (1 - soft)


# wedges cut off from the outside by a wide blended band: cleared with a 7 px reach, only at these HD points
WEDGE_HINTS = {"creator/female/build_plus.png": [(226 + 4 * PAD, 2186)]}  # HD px on the creator canvas


def clear_light_wedges(rgba, hints=()):
    """Last pass for QC's pale wedges: a light, neutral patch (min > 232, r - b < 10) that is small for its
    size of picture, touches the transparent outside, and has a border more than a quarter background is halo.
    Eyes and teeth do not touch the outside; buckles, puffs and tees are too big or too warm."""
    a = rgba[..., 3]
    rgb = rgba[..., :3]
    cand = (a > 128) & (rgb.min(axis=2) > 232) & ((rgb[..., 0] - rgb[..., 2]) < 10)
    if not cand.any():
        return
    limit = 600 * (rgba.shape[0] / 2048) ** 2
    outside = a < 128
    kill = np.zeros(a.shape, bool)
    # the whole light area a patch belongs to (any hue): a buckle or sneaker is big even when its brightest
    # pieces are small, and must never be cut (QC 8cebe57)
    lab200, areas = components((a > 128) & (rgb.min(axis=2) > 200))
    _, pcs = components(cand)
    for p in pcs:
        if len(p) > limit:
            continue
        li = lab200[p[0, 0], p[0, 1]]
        if li and len(areas[li - 1]) > limit:
            continue
        y0, y1 = max(p[:, 0].min() - 2, 0), p[:, 0].max() + 3
        x0, x1 = max(p[:, 1].min() - 2, 0), p[:, 1].max() + 3
        sub = np.zeros((y1 - y0, x1 - x0), bool); sub[p[:, 0] - y0, p[:, 1] - x0] = True
        # a blended band up to ~8 HD px often sits between the wedge and the outside, so "outside" reaches 7 px in
        y0, y1 = max(y0 - 9, 0), y1 + 9
        x0, x1 = max(x0 - 9, 0), x1 + 9
        sub = np.zeros((y1 - y0, x1 - x0), bool); sub[p[:, 0] - y0, p[:, 1] - x0] = True
        wide = any(y0 - 20 <= hy <= y1 + 20 and x0 - 20 <= hx <= x1 + 20 for hx, hy in hints)
        near_out = outside[y0:y1, x0:x1]
        if wide:
            near_out = np.asarray(Image.fromarray((near_out * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(15))) > 0
        ring = (np.asarray(Image.fromarray((sub * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0) & ~sub
        if ring.any() and near_out[ring].mean() > (0.25 if wide else 0.5):
            kill[p[:, 0], p[:, 1]] = True
            # and the light blend band between it and the outside (skin and cloth have a darker channel)
            grow = np.asarray(Image.fromarray((sub * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(17))) > 0
            band = grow & near_out & wide & (rgb[y0:y1, x0:x1].min(axis=2) > 130)
            kill[y0:y1, x0:x1] |= band
    if kill.any():  # feathered, so the cut leaves no hard notch
        ys, xs = np.nonzero(kill)
        y0, y1, x0, x1 = max(ys.min() - 8, 0), ys.max() + 9, max(xs.min() - 8, 0), xs.max() + 9
        k = kill[y0:y1, x0:x1]
        soft = np.asarray(Image.fromarray((k * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))).astype(float) / 255
        soft = np.maximum(soft * 1.6, k).clip(0, 1)
        a[y0:y1, x0:x1] *= 1 - soft


def taper_braid_ends(canvas):
    """QC fd191af: the box-braid source cell crops every braid on one straight line. Each strand at the
    bottom gets its own rounded tip: its width narrows along an ellipse over ~1.3x its width."""
    al = canvas[..., 3]
    ys = np.nonzero(al.max(1) > 128)[0]
    if not len(ys):
        return
    yb = int(ys.max())
    row = al[yb - 2] > 128
    d = np.diff(np.r_[0, row.astype(int), 0])
    runs = list(zip(np.nonzero(d == 1)[0], np.nonzero(d == -1)[0]))
    if not runs:
        return
    med = np.median([e - s for s, e in runs])
    strands = []
    for s, e in runs:
        n = max(1, int(round((e - s) / (med * 1.0))) if (e - s) > 1.6 * med else 1)
        step = (e - s) / n
        strands += [(s + k * step, s + (k + 1) * step) for k in range(n)]
    xx = np.arange(al.shape[1])
    H = al.shape[0]
    for i, (s, e) in enumerate(strands):
        w = e - s
        L = 0.8 * w
        end = yb - (0.0, 0.55, 0.25, 0.8)[i % 4] * w  # staggered, so the tips don't line up
        cx, hw = (s + e) / 2, w / 2
        # the strand's columns plus the pale anti-aliased fringe of the old straight cut on its outer sides
        first, last = i == 0 or strands[i - 1][1] < s - 0.5, i == len(strands) - 1 or strands[i + 1][0] > e + 0.5
        c0, c1 = int(np.floor(s)) - (4 if first else 0), int(np.ceil(e)) + (4 if last else 0)
        for y in range(int(end - L), min(H, yb + 6)):
            if y > end:
                al[y, c0:c1] = 0
                continue
            t = (y - (end - L)) / L
            half = hw * np.sqrt(max(0.0, 1 - t * t))
            keep = np.clip(half - np.abs(xx[c0:c1] + 0.5 - cx) + 0.5, 0, 1)  # 1 px anti-aliased edge
            al[y, c0:c1] *= keep
    # slivers of the old cut left beside the tips (slanted outer braids): any run under 10 px wide goes
    for y in range(int(yb - 2 * med), min(H, yb + 6)):
        row = al[y] > 40
        d = np.diff(np.r_[0, row.astype(int), 0])
        for s0, e0 in zip(np.nonzero(d == 1)[0], np.nonzero(d == -1)[0]):
            if e0 - s0 < 10:
                al[y, max(0, s0 - 1):e0 + 1] = 0


def save(rgba, path, height=GAME_H, crop=True):
    clear_light_wedges(rgba, WEDGE_HINTS.get(str(path), ()))
    # clear_crevice_halo(rgba) is off: the HD pass either holed eyes/buckles or missed the wedges.
    # Halo wedges are removed on the 1x mask in cut_sheet instead.
    im = Image.fromarray(rgba.clip(0, 255).astype(np.uint8))
    if crop:
        im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
    hd_path = ROOT / "hd" / path
    hd_path.parent.mkdir(parents=True, exist_ok=True)
    im.save(hd_path, optimize=True)
    out = im.resize((round(im.width * height / im.height), height), Image.LANCZOS)
    (ROOT / path).parent.mkdir(parents=True, exist_ok=True)
    out.save(ROOT / path, optimize=True)
    return im.size, out.size


def pieces_by_cell(mask, edges):
    """Assign each foreground shape to the cell (x ranges) holding its centre: burst marks go with their bust."""
    lab, comps = components(mask > 127)
    owner = np.zeros(len(comps) + 1, int)
    for i, p in enumerate(comps, 1):
        cx = p[:, 1].mean()
        owner[i] = next(k for k in range(len(edges) - 1) if edges[k] <= cx < edges[k + 1])
    return lab, owner


def _corr(I, K):
    H, W = I.shape; h, w = K.shape
    s = (H + h, W + w)
    F = np.fft.irfft2(np.fft.rfft2(I, s) * np.conj(np.fft.rfft2(K, s)), s)
    return F[: H - h + 1, : W - w + 1]


def match(src, box, dst, search, scales):
    """Best placement of src[box] (scaled) inside dst[search], by colour SSD. Returns (scale, x, y) top-left."""
    T0 = Image.fromarray(src.astype(np.uint8)).crop(box)
    D = dst[search[1]: search[3], search[0]: search[2]].astype(float)
    best = None
    for s in scales:
        T = np.asarray(T0.resize((max(1, round(T0.width * s)), max(1, round(T0.height * s))), Image.BILINEAR)).astype(float)
        h, w = T.shape[:2]
        if h > D.shape[0] or w > D.shape[1]:
            continue
        ones = np.ones((h, w))
        ssd = sum(_corr(D[..., c] ** 2, ones) - 2 * _corr(D[..., c], T[..., c]) + (T[..., c] ** 2).sum() for c in range(3))
        y, x = np.unravel_index(np.argmin(ssd), ssd.shape)
        if best is None or ssd[y, x] < best[0]:
            best = (ssd[y, x], s, x + search[0], y + search[1])
    return best[1:]


def drop_specks(rgba, min_small=150):
    """Zero the alpha of small islands (leftover edge bits), measured on a 1/4 grid."""
    a = rgba[..., 3] > 20
    h, w = a.shape[0] // S, a.shape[1] // S
    g = a[: h * S, : w * S].reshape(h, S, w, S).any(axis=(1, 3))
    lab, comps = components(g)
    for p in comps:
        if len(p) < min_small:
            for y, x in p:
                rgba[y * S:(y + 1) * S, x * S:(x + 1) * S, 3] = 0


def iris_near(small, x, y, r=16):
    """Centre of the biggest dark iris blob within r px of (x, y)."""
    x0, y0 = int(x - r), int(y - r)
    win = small[y0:y0 + 2 * r, x0:x0 + 2 * r]
    _, comps = components(win.max(2) < 100)
    comps = [c for c in comps if len(c) > 30]
    if not comps:
        return (x, y)
    c = max(comps, key=lambda c: len(c) - 2 * np.hypot(c[:, 1].mean() - r, c[:, 0].mean() - r))
    return (c[:, 1].mean() + x0, c[:, 0].mean() + y0)


def hairish(rgb):
    """Brown hair pixels (any shade), not skin (orange, red > 190), not tee, not denim."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    return (r < 185) & (r > b) & (g < 120) & (r - g > 15)


def clear_hand_gaps(canvas):
    """Thumb gaps of the relaxed hands (2026-12-11). The generated gap is near-white, not lilac, so the key
    misses it and Real-ESRGAN paints it pale. QC cdb258c: clearing it left a speckled pale rim that shows on dark
    skins, so the sliver and its rim are painted in the surrounding skin colour instead, and tiny see-through
    holes inside the hand band are closed."""
    H, W = canvas.shape[:2]
    y0, y1 = int(H * 0.44), int(H * 0.66)
    for x0, x1 in ((0, int(W * 0.3)), (int(W * 0.7), W)):
        reg = canvas[y0:y1, x0:x1]
        pale = (reg[..., :3].min(axis=2) > 165) & (reg[..., 3] > 0)
        _, parts = components(pale)
        for pt in parts:
            hh, ww = np.ptp(pt[:, 0]) + 1, np.ptp(pt[:, 1]) + 1
            if len(pt) < 4000 and min(hh, ww) <= 28:
                m = np.zeros(pale.shape, bool); m[pt[:, 0], pt[:, 1]] = True
                grown = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))) > 0
                ring = grown & ~m & (reg[..., 3] > 200) & (reg[..., :3].min(axis=2) < 150)
                if not ring.any():
                    continue
                col = np.median(reg[..., :3][ring], axis=0)
                fill = grown & (reg[..., :3].min(axis=2) > 140)
                reg[..., :3][fill] = col
                reg[..., 3][fill] = 255
        # see-through specks enclosed by the hand
        holes = reg[..., 3] < 128
        _, hp = components(holes)
        for pt in hp:
            if len(pt) < 200 and pt[:, 0].min() > 0 and pt[:, 1].min() > 0 and pt[:, 0].max() < reg.shape[0] - 1 and pt[:, 1].max() < reg.shape[1] - 1:
                m = np.zeros(holes.shape, bool); m[pt[:, 0], pt[:, 1]] = True
                ring = (np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0) & ~m
                if (reg[..., 3][ring] > 200).all():
                    reg[..., :3][m] = np.median(reg[..., :3][ring], axis=0)
                    reg[..., 3][m] = 255


def main():
    report = {}
    for base, cfg in SHEETS.items():
        # 1. default full body + mood busts from the pose sheet
        small, mask, hd = cut_sheet(cfg["pose"])
        W = small.shape[1]
        lab, comps = components(mask > 127)
        sizes = [len(p) for p in comps]
        body = int(np.argmax([len(p) if p[:, 1].mean() < W / 3 else 0 for p in comps])) + 1
        body_x1 = comps[body - 1][:, 1].max()
        cx = [p[:, 1].mean() for p in comps]
        rest = sorted({round(c) for i, c in enumerate(cx, 1) if i != body and sizes[i - 1] > 2000})
        # cells: the body, then the three busts split at the gaps between the big shapes
        bust_cx = sorted(cx[i] for i in range(len(comps)) if i + 1 != body and sizes[i] > 2000)
        bounds = [0, (body_x1 + bust_cx[0]) / 2 if bust_cx else W] + [(bust_cx[i] + bust_cx[i + 1]) / 2 for i in range(len(bust_cx) - 1)] + [W]
        owner = np.zeros(len(comps) + 1, int)
        for i, p in enumerate(comps, 1):
            owner[i] = 0 if i == body else next(k for k in range(len(bounds) - 1) if bounds[k] <= cx[i - 1] < bounds[k + 1])
        labhd = np.kron(lab, np.ones((S, S), np.int32))
        names = [f"{base}.png", f"moods/{base}_happy.png", f"moods/{base}_think.png", f"moods/{base}_cheer.png"]
        grown = {}
        for k, name in enumerate(names):
            ids = [i for i in range(1, len(comps) + 1) if owner[i] == k]
            m = np.isin(lab, ids)
            m = np.asarray(Image.fromarray(m.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5))) > 0  # keep the soft edge band
            mh = np.kron(m, np.ones((S, S), bool))
            piece = hd.copy(); piece[..., 3] *= mh
            report[name] = save(piece, name)

        # 2. builds on a shared canvas, head at a fixed spot, head removed above the neck line
        small, mask, hd = cut_sheet(cfg["builds"], pocket_min=5)
        fb = cfg["face_build"]
        heads = []
        for c in range(4):
            sc, x, y = match(small, fb, small, (c * 384, 0, (c + 1) * 384, 400), [1.0])
            heads.append((x, y))
        layout = {"canvas_small": [CANVAS_W, small.shape[0]], "scale_hd": S, "neck_y": cfg["neck"],
                  "order": ["build", "hair"], "builds": {}, "hair": {}}
        for c, bname in enumerate(BUILDS[base]):
            x0 = heads[c][0] - HEAD_X
            dy = heads[c][1] - fb[1]
            canvas = np.zeros((small.shape[0] * S, CANVAS_W * S, 4))
            sx0, sx1 = max(0, x0), min(small.shape[1], x0 + CANVAS_W)
            canvas[:, (sx0 - x0) * S:(sx1 - x0) * S] = hd[:, sx0 * S:sx1 * S]
            # the wider slice may catch a neighbour's hand: drop shapes centred in the added side bands
            am = np.asarray(Image.fromarray((canvas[..., 3] > 8).astype(np.uint8) * 255).resize((CANVAS_W, small.shape[0]), Image.NEAREST)) > 0
            _, parts = components(am)
            for pt in parts:
                if not PAD <= pt[:, 1].mean() < CANVAS_W - PAD:
                    for y, x in pt:
                        canvas[y * S:(y + 1) * S, x * S:(x + 1) * S, 3] = 0
            if dy:
                canvas = np.roll(canvas, -dy * S, axis=0)
            neck = cfg["neck"] * S
            canvas[:neck, :, 3] = 0
            below = canvas[neck: neck + 70 * S]
            hm = hairish(below[..., :3]) & (below[..., 3] > 0)
            hm = np.asarray(Image.fromarray(hm.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(9))) > 0
            below[..., 3] = np.where(hm, 0, below[..., 3])  # the base ponytail tip and its edge
            drop_specks(canvas)
            clear_hand_gaps(canvas)
            report[f"creator/{base}/build_{bname}.png"] = save(canvas, f"creator/{base}/build_{bname}.png", crop=False)
            layout["builds"][bname] = f"build_{bname}.png"

        # 3. hair heads, registered to the build head
        hsmall, hmask, hhd = cut_sheet(cfg["hair"])
        fh = cfg["face_hair"]
        H2, W2 = hsmall.shape[0] // 2, hsmall.shape[1] // 5
        hlab, hcomps = components(hmask > 127)
        # where the hair-sheet face sits on the athletic build (build canvas coords)
        bsmall = small
        # registration by the eyes (measured iris centres): athletic build eyes -> canvas coords
        (l, r_) = cfg["eyes_build"]
        bmx = (l[0] + r_[0]) / 2 - heads[1][0] + HEAD_X
        bmy = (l[1] + r_[1]) / 2 - (heads[1][1] - fb[1])
        bgap = float(np.hypot(r_[0] - l[0], r_[1] - l[1]))
        for i, style in enumerate(HAIR[base]):
            r, c = divmod(i, 5)
            cell = (c * W2, r * H2, (c + 1) * W2, (r + 1) * H2)
            si, xi, yi = match(hsmall, fh, hsmall, (cell[0], cell[1], cell[2], cell[1] + int(0.62 * H2)), np.arange(0.85, 1.20, 0.0125))
            # this cell's eyes: predicted from the face match, refined on the irises
            e0 = cfg["eyes_hair"]
            ce = [iris_near(hsmall, xi + si * (ex - fh[0]), yi + si * (ey - fh[1])) for ex, ey in e0]
            cmx, cmy = (ce[0][0] + ce[1][0]) / 2, (ce[0][1] + ce[1][1]) / 2
            k = bgap / float(np.hypot(ce[1][0] - ce[0][0], ce[1][1] - ce[0][1]))  # cell px -> canvas px
            layout["hair"].setdefault("_reg", {})[style] = [round(cmx, 1), round(cmy, 1), round(k, 4)]
            # cell piece at HD, head only: above the neck line, plus hair below it
            own = np.zeros(len(hcomps) + 1, bool)
            for j, p in enumerate(hcomps, 1):
                wide = np.ptp(p[:, 1]) > 1.2 * W2
                own[j] = (not wide) and cell[0] <= p[:, 1].mean() < cell[2] and cell[1] <= p[:, 0].mean() < cell[3]
            cm = own[hlab] | (np.isin(hlab, [j for j, p in enumerate(hcomps, 1) if np.ptp(p[:, 1]) > 1.2 * W2]) & (np.arange(hlab.shape[1])[None, :] >= cell[0]) & (np.arange(hlab.shape[1])[None, :] < cell[2]))
            cm[: cell[1]] = False; cm[cell[3]:] = False
            xs = np.nonzero(cm.any(0))[0]
            cell = (int(xs.min()) - 2, cell[1], int(xs.max()) + 3, cell[3])
            cm = cm[cell[1]:cell[3], cell[0]:cell[2]]
            piece = hhd[cell[1] * S:cell[3] * S, cell[0] * S:cell[2] * S].copy()
            cm = np.asarray(Image.fromarray(cm.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5))) > 0
            piece[..., 3] *= np.kron(cm, np.ones((S, S), bool))
            # neck line in cell coords: canvas neck -> cell
            neck_cell = (cfg["neck"] - bmy) / k + cmy - cell[1]
            yy = np.arange(piece.shape[0])[:, None] / S
            overlap = 6 / k  # skin overlap below the neck line, hides the seam
            keep = (yy < neck_cell) | hairish(piece[..., :3])
            fade = np.clip((neck_cell + overlap - yy) / overlap, 0, 1)
            piece[..., 3] *= np.where(keep, 1.0, np.where(yy < neck_cell + overlap, fade, 0))
            # drop hair-coloured junk far below (shirt folds are not brown, but be safe): nothing below the shoulders' bottom
            img = Image.fromarray(piece.clip(0, 255).astype(np.uint8))
            img = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)
            canvas = Image.new("RGBA", (CANVAS_W * S, hsmall.shape[0] * S if False else small.shape[0] * S))
            ox = round((bmx + (cell[0] - cmx) * k) * S)
            oy = round((bmy + (cell[1] - cmy) * k) * S)
            canvas.alpha_composite(img, (max(0, ox), max(0, oy)), (max(0, -ox), max(0, -oy)))
            canvas = np.asarray(canvas).astype(float)
            drop_specks(canvas)
            if style == "box_braids":
                taper_braid_ends(canvas)
            report[f"creator/{base}/hair_{i + 1:02d}_{style}.png"] = save(canvas, f"creator/{base}/hair_{i + 1:02d}_{style}.png", crop=False)
            layout["hair"][style] = f"hair_{i + 1:02d}_{style}.png"
        layout["registration"] = layout["hair"].pop("_reg")
        (ROOT / "creator" / base / "layout.json").write_text(json.dumps(layout, indent=2))
    for k, v in report.items():
        print(k, v)


ISLANDERS = ["lea", "kemi", "ben", "mia", "tomas", "cousin", "buyer"]
ISLANDER_MOODS = ["worried", "relieved", "thankful"]


def islanders():
    """Islander sheets: full body on the left, three busts to its right (busts may touch).
    Run: python3 tools/cut_player.py islanders  -> art/characters_2d/islanders/<name>.png, moods/<name>_<mood>.png"""
    global ROOT
    ROOT = ROOT.parent / "islanders"
    for name in ISLANDERS:
        small, mask, hd = cut_sheet(f"{name}_v1")
        W = small.shape[1]
        fg = mask > 127
        lab, comps = components(fg)
        body = max(range(len(comps)), key=lambda i: len(comps[i]) if comps[i][:, 1].mean() < W / 3 else 0) + 1
        bx1 = int(comps[body - 1][:, 1].max())
        # bust zone starts after the body; split it into three at the emptiest columns near 1/3 and 2/3
        others = fg & (lab != body)
        cols = others.sum(axis=0).astype(float)
        xs = np.nonzero(cols)[0]
        z0, z1 = max(int(xs.min()), bx1 // 2), int(xs.max()) + 1
        # curved seams: a top-to-bottom path through the bust zone that crosses as little of the art as it can
        cuts, seams = [], []
        for f in (1 / 3, 2 / 3):
            c = z0 + f * (z1 - z0)
            lo, hi = int(c - (z1 - z0) * 0.14), int(c + (z1 - z0) * 0.14)
            cost = others[:, lo:hi].astype(float) * 100 + 1
            acc = cost.copy(); back = np.zeros(cost.shape, int)
            for y in range(1, cost.shape[0]):
                prev = np.stack([np.r_[np.inf, acc[y - 1, :-1]], acc[y - 1], np.r_[acc[y - 1, 1:], np.inf]])
                k = prev.argmin(0); back[y] = k - 1
                acc[y] = cost[y] + prev[k, np.arange(cost.shape[1])]
            x = int(acc[-1].argmin()); path = np.zeros(cost.shape[0], int)
            for y in range(cost.shape[0] - 1, -1, -1):
                path[y] = x + lo; x += back[y, x] if y else 0
                x = min(max(x, 0), cost.shape[1] - 1)
            seams.append(path); cuts.append(int(np.median(path)))
        colx = np.arange(W)[None, :]
        left_of = [colx < sm[:, None] for sm in seams]
        # small marks (bursts, puffs) close to the body belong to the body
        near_body = np.zeros_like(fg)
        for i, p in enumerate(comps, 1):
            if i != body and len(p) < 3000 and p[:, 1].mean() < bx1 + 25:
                near_body[p[:, 0], p[:, 1]] = True
        others = others & ~near_body
        parts = [(lab == body) | near_body,
                 others & left_of[0],
                 others & ~left_of[0] & left_of[1],
                 others & ~left_of[1]]
        # drop slivers a seam cut off a neighbour: small pieces touching the seam
        for j in (1, 2, 3):
            _, pcs = components(parts[j])
            big = max(len(p) for p in pcs)
            for p in pcs:
                if len(p) < 0.08 * big:
                    on_seam = any(np.abs(p[:, 1] - sm[p[:, 0]]).min() <= 2 for sm in seams)
                    if on_seam:
                        parts[j][p[:, 0], p[:, 1]] = False
        # small marks in the bust zone go to the bust whose art is nearest to them
        marks = [p for i, p in enumerate(comps, 1) if i != body and len(p) < 3000 and others[p[0, 0], p[0, 1]]]
        for p in marks:
            for j in (1, 2, 3):
                parts[j][p[:, 0], p[:, 1]] = False
        solid = [np.argwhere(parts[j])[::25] for j in (1, 2, 3)]
        for p in marks:
            cy, cx = p.mean(0)
            d = [np.hypot(q[:, 0] - cy, q[:, 1] - cx).min() if len(q) else np.inf for q in solid]
            parts[1 + int(np.argmin(d))][p[:, 0], p[:, 1]] = True
        names = [f"{name}.png"] + [f"moods/{name}_{m}.png" for m in ISLANDER_MOODS]
        for m, out in zip(parts, names):
            m = np.asarray(Image.fromarray(m.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5))) > 0
            piece = hd.copy(); piece[..., 3] *= np.kron(m, np.ones((S, S), bool))
            print(out, save(piece, out), "cuts", cuts)


if __name__ == "__main__":
    import sys
    islanders() if sys.argv[1:] == ["islanders"] else main()
