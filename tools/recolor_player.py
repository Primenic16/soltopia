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
}
# hair ramps: shadow, mid, highlight
HAIRS = {
    "black": [(22, 20, 28), (44, 40, 52), (84, 78, 96)],
    "dark_brown": None,  # original
    "brown": [(86, 48, 26), (140, 84, 44), (196, 132, 76)],
    "auburn": [(96, 30, 18), (166, 62, 30), (226, 116, 60)],
    "blonde": [(170, 118, 52), (230, 184, 96), (252, 228, 156)],
    "pink": [(170, 56, 122), (232, 112, 176), (252, 182, 218)],
}


def hsv(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx, mn = rgb.max(axis=2), rgb.min(axis=2)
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
    # hue 17..40 only: the coral wristband (hue ~10) and red details keep their colour
    w_skin = warm * smooth(s, 0.35, 0.5) * smooth(v, 0.56, 0.72) * smooth(h, 14, 18) * (1 - smooth(h, 40, 46))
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


def skin_map(rgb, src, dst):
    return np.clip(rgb * (np.array(dst, float) / src), 0, 255)


def hair_map(rgb, lo, mid, hi, ramp):
    lum = rgb @ np.array([0.3, 0.59, 0.11])
    ramp = np.array(ramp, float)
    t = np.clip((lum - lo) / (hi - lo), -0.3, 1.4)
    lo_part = ramp[0] + (ramp[1] - ramp[0]) * np.clip(t / 0.5, None, 1)[..., None]
    hi_part = ramp[1] + (ramp[2] - ramp[1]) * np.clip((t - 0.5) / 0.5, 0, None)[..., None]
    return np.clip(np.where((t < 0.5)[..., None], lo_part, hi_part), 0, 255)


def recolor(rgba, skin, hair, stats):
    rgb = rgba[..., :3].astype(float)
    w_skin, w_hair = stats["w"]
    out = rgb.copy()
    if skin is not None:
        out = out * (1 - w_skin[..., None]) + skin_map(rgb, stats["skin_src"], skin) * w_skin[..., None]
    if hair is not None and w_hair.any():
        out = out * (1 - w_hair[..., None]) + hair_map(rgb, *stats["hair_lum"], hair) * w_hair[..., None]
    return np.dstack([out, rgba[..., 3]]).round().clip(0, 255).astype(np.uint8)


def analyse(rgba, head):
    w = weights(rgba, head)
    rgb = rgba[..., :3].astype(float)
    core = w[0] > 0.95
    st = {"w": w, "skin_src": np.median(rgb[core], axis=0) if core.any() else np.array([248, 152, 72.0])}
    if head and (w[1] > 0.95).any():
        lum = rgb[w[1] > 0.95] @ np.array([0.3, 0.59, 0.11])
        lo, mid, hi = np.percentile(lum, [5, 50, 95])
        st["hair_lum"] = (lo, mid, hi)
    else:
        st["w"] = (w[0], np.zeros_like(w[1]))
    return st


def write(img, rel, base):
    """Only the game file is stored: every variant is rebuilt exactly from the 4K master by this tool,
    so 4K PNG copies of 768 variants would add gigabytes and nothing new."""
    hd = Image.fromarray(img)
    w = round(hd.width * WEB_H / hd.height)
    webp = WEB / base / "creator" / Path(str(rel).replace("tones/", "")).with_suffix(".webp")
    webp.parent.mkdir(parents=True, exist_ok=True)
    hd.resize((w, WEB_H), Image.LANCZOS).save(webp, quality=90, method=6)


def layers(base):
    return json.loads((ART / "creator" / base / "layout.json").read_text())


def run_base(base, board=False):
    src = ART / "hd" / "creator" / base
    builds = sorted(src.glob("build_*.png"))
    hairs = sorted(src.glob("hair_*.png"))
    for f in builds:
        rgba = np.asarray(Image.open(f).convert("RGBA"))
        st = analyse(rgba, head=False)
        for sk, col in SKINS.items():
            write(recolor(rgba, col, None, st), Path("tones") / sk / f.name, base)
        print(base, f.name, flush=True)
    for f in hairs:
        rgba = np.asarray(Image.open(f).convert("RGBA"))
        st = analyse(rgba, head=True)
        for sk, col in SKINS.items():
            for hc, ramp in HAIRS.items():
                write(recolor(rgba, col, ramp, st), Path("tones") / sk / hc / f.name, base)
        print(base, f.name, flush=True)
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
        for b in ("female", "male"):
            run_base(b)
