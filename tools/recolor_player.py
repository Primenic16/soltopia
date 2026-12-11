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
    "golden": None,  # original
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


def grow(mask, px):
    return np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * px + 1))) > 0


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
        # brows follow the hair colour too (a brow that touches the hair would otherwise change alone):
        # mid-size dark shapes that do not touch the eye whites and sit above the eyes; the mouth sits below
        white = grow((s < 0.2) & (v > 0.85) & (a > 0), 3)
        eyes = [p for p in comps if 1000 * scale < len(p) <= 6000 * scale and white[p[:, 0], p[:, 1]].mean() > 0.05]
        if eyes:
            eye_y = min(p[:, 0].mean() for p in eyes)
            for p in comps:
                if 1000 * scale < len(p) <= 8000 * scale and white[p[:, 0], p[:, 1]].mean() < 0.02 and p[:, 0].mean() < eye_y:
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
    rel = hsv_to_rgb(dh + (h - sh), np.clip(ds + 2 * (s - ss), 0, 1), np.clip(dv * v / max(sv, 1e-3), 0, 1))
    L = (rgb @ LUM) / (src @ LUM)
    lum = dst * np.minimum(L, 1)[..., None]
    t = np.clip((1 - (dst @ LUM) / (src @ LUM)) * 1.6, 0, 1)
    out = np.where((L <= 1)[..., None], rel * (1 - t) + lum * t, rel)
    return np.clip(out, 0, 255)


def hair_map(rgb, lo, mid, hi, ramp):
    lum = rgb @ np.array([0.3, 0.59, 0.11])
    ramp = np.array(ramp, float)
    t = np.clip((lum - lo) / (hi - lo), -0.3, 1.4)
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
        return out
    rgb = rgba[..., :3][act].astype(float)
    ws, wh, mm = w_skin[act][:, None], w_hair[act][:, None], m[act][:, None]
    o = rgb.copy()
    if skin is not None:
        o = o * (1 - ws) + skin_map(rgb, stats["skin_src"], skin) * ws
    if hair is not None and w_hair.any():
        o = o * (1 - wh) + hair_map(rgb, *stats["hair_lum"], hair) * wh
    if "fade" in stats and (skin is not None or hair is not None):
        _, a, H = stats["fade"]
        h_part = hair_map(H[None, :], *stats["hair_lum"], hair)[0] if hair is not None else H
        s_part = np.array(skin, float) if skin is not None else stats["skin_src"]
        fade = h_part + a[act][:, None] * (s_part - h_part)
        o = o * (1 - mm) + fade * mm
    out[..., :3][act] = o.round().clip(0, 255).astype(np.uint8)
    return out


def analyse(rgba, head):
    w = weights(rgba, head)
    rgb = rgba[..., :3].astype(float)
    core = w[0] > 0.95
    st = {"w": w, "skin_src": np.median(rgb[core], axis=0) if core.any() else np.array([248, 152, 72.0])}
    if head and (w[1] > 0.95).any():
        lum = rgb[w[1] > 0.95] @ np.array([0.3, 0.59, 0.11])
        lo, mid, hi = np.percentile(lum, [5, 50, 95])
        st["hair_lum"] = (lo, mid, hi)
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
        if fade.any():
            region = grow(fade, int(40 * rgba.shape[0] / 4096)) & (rgba[..., 3] > 0)
            soft = np.asarray(Image.fromarray((region * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))) / 255.0
            # the whole fade gradient, from plain hair (keeps its texture) to plain skin (keeps its shading);
            # the greyish skin end must not go through the light-skin map, which lifts its blue to lilac
            st["fade"] = (soft * smooth(proj, 0.06, 0.22) * (1 - smooth(proj, 0.9, 1.0)), np.clip(proj, 0, 1), H)
    else:
        st["w"] = (w[0], np.zeros_like(w[1]))
    return st


# ---- neck seam (QC via the UI session, 2026-12-11): the head layer's neck and the build's neck met with
# different widths and no overlap, so a square notch showed (worst on dark skin). Each build gets a neck
# bridge tapering from the head's neck width (at TOP) to its own neck (at BOT), and the head's neck skin
# fades out over FADE so the bridge shows through. Rows are 4K-master rows. Hair over the neck is kept.
NECK = {"female": {"top": 930, "fade": (935, 972), "bot": 1000},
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


def neck_fix_build(rgba, base, head_edges):
    """Neck bridge in flat neck colour: from the head's neck span at TOP to the build's own span at BOT,
    painted over the build's leftover chin scoop and its old chin-shadow strokes (shirt pixels are kept)."""
    n = NECK[base]
    out = rgba.astype(float).copy()
    bl, br = skin_cols(rgba, n["bot"]) or head_edges
    h, s, v = hsv(rgba[..., :3].astype(float))
    skin = (rgba[..., 3] > 200) & (s > 0.4) & (v > 0.6) & (h > 13) & (h < 40)
    lit = skin[n["bot"]:n["bot"] + 40]
    col = np.median(rgba[n["bot"]:n["bot"] + 40][lit][:, :3].astype(float), axis=0)
    shirt = (rgba[..., 3] > 128) & ~skin & (v > 0.85) & (s < 0.25)
    X = np.arange(rgba.shape[1])
    orig = rgba.astype(float)
    for y in range(n["top"], n["bot"] + 25):
        t = min((y - n["top"]) / (n["bot"] - n["top"]), 1)
        t = t * t * (3 - 2 * t)
        e = skin_cols(rgba, y) if y > n["bot"] else None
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
        k = np.clip((y - (n["bot"] - 25)) / 50, 0, 1)
        k = k * k * (3 - 2 * k)
        out[y] = out[y] * (1 - k) + orig[y] * k
    # the last rows blend into the build's own neck below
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
    if kind == "build":
        rgba = neck_fix_build(np.asarray(Image.open(f).convert("RGBA")), base, edges)
        st = analyse(rgba, head=False)
        for sk, col in SKINS.items():
            write(recolor(rgba, col, None, st), Path("tones") / sk / f.name, base)
    else:
        rgba = neck_fix_head(np.asarray(Image.open(f).convert("RGBA")), base)
        st = analyse(rgba, head=True)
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
            heads.append((rgba, analyse(rgba, head=True)))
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
