"""Export the island clothes shop: every garment in every colourway, for every build, plus shop thumbnails
and a manifest the UI reads.

Input: shade maps from tools/make_outfits.py (art/characters_2d/player/hd/creator/<base>/clothes/shade/).
Output:
  public/art/flat/player/<base>/creator/clothes/<item>_<build>.webp   (596x1440, same frame as base_<build>)
  public/art/flat/shop/clothes/<item>.webp                             (512x512 shop thumbnail)
  public/art/flat/shop/outfits.json                                    (catalogue + layer order)
Item id = <garment>__<colourway>. Run: python3 tools/export_outfits.py
"""
import json
import sys
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import make_outfits as mo  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
HD = ROOT / "art/characters_2d/player/hd/creator"
PUB = ROOT / "public/art/flat"
BUILDS = {"female": ["slim", "athletic", "curvy", "plus"], "male": ["slim", "athletic", "broad", "plus"]}

# colourway: ("print", print_name, palette) or ("plain", (r, g, b))
P = lambda n, pal: ("print", n, pal)  # noqa: E731
C = lambda *rgb: ("plain", rgb)  # noqa: E731
GARMENTS = {
    # tops
    "tropical_shirt": ("top", "Tropical shirt", {"hibiscus_sunset": P("hibiscus", "sunset"), "palms_sky": P("palms", "sky"),
                       "pineapple_lemon": P("pineapple", "lemon"), "hibiscus_solana": P("hibiscus", "solana"),
                       "coral": C(240, 120, 90)}),
    "open_shirt": ("top", "Open resort shirt", {"palms_lagoon": P("palms", "lagoon"), "hibiscus_night": P("hibiscus", "night"),
                   "shells_sand": P("shells", "sand"), "white": C(248, 246, 240)}),
    "knot_shirt": ("top", "Knotted linen shirt", {"white": C(248, 245, 235), "sage": C(150, 185, 150),
                   "suns_sky": P("suns", "sky")}),
    "tee": ("top", "Oversized tee", {"white": C(250, 250, 250), "mint": C(120, 225, 190),
            "pineapple_lemon": P("pineapple", "lemon"), "waves_lagoon": P("waves", "lagoon")}),
    "tank_top": ("top", "Muscle tank", {"white": C(250, 250, 250), "black": C(40, 40, 46),
                 "waves_night": P("waves", "night")}),
    "gym_top": ("top", "Cut-out gym top", {"black": C(40, 40, 46), "suns_night": P("suns", "night"),
                "coral": C(250, 120, 110)}),
    # dresses
    "maxi_dress": ("dress", "Tiered maxi dress", {"waves_lagoon": P("waves", "lagoon"), "hibiscus_sunset": P("hibiscus", "sunset"),
                   "terracotta": C(205, 100, 70), "palms_jungle": P("palms", "jungle")}),
    # bottoms
    "jeans": ("bottom", "Straight jeans", {"indigo": C(50, 70, 120), "light_wash": C(110, 150, 200), "black": C(45, 45, 52)}),
    "denim_shorts": ("bottom", "Denim shorts", {"light_wash": C(110, 150, 200), "indigo": C(60, 80, 130), "white": C(245, 245, 240)}),
    "wide_trousers": ("bottom", "Wide linen trousers", {"palms_jungle": P("palms", "jungle"), "cream": C(240, 230, 205),
                      "shells_sand": P("shells", "sand")}),
    "leggings": ("bottom", "High-waist leggings", {"navy": C(24, 34, 74), "black": C(40, 40, 46), "waves_lagoon": P("waves", "lagoon")}),
    "boardshorts": ("bottom", "Boardshorts", {"waves_sunset": P("waves", "sunset"), "hibiscus_solana": P("hibiscus", "solana"),
                    "navy": C(30, 45, 95), "palms_sky": P("palms", "sky")}),
    "linen_shorts": ("bottom", "Linen shorts", {"sand": C(225, 205, 165), "white": C(245, 243, 235), "sage": C(150, 180, 145)}),
    # swimwear: the swim base's own bikini / trunks, recoloured (worn under everything)
    "bikini": ("swim", "Bikini", {"hibiscus_sunset": P("hibiscus", "sunset"), "waves_lagoon": P("waves", "lagoon"),
               "suns_night": P("suns", "night"), "coral": C(250, 115, 95), "mint": C(110, 225, 190), "black": C(40, 40, 46)}),
    "swim_trunks": ("swim", "Swim trunks", {"waves_sunset": P("waves", "sunset"), "palms_sky": P("palms", "sky"),
                    "navy": C(30, 45, 95), "coral": C(245, 110, 85)}),
    # shoes
    "sneakers": ("shoes", "Canvas sneakers", {"white": C(250, 250, 250), "black": C(45, 45, 50), "coral": C(245, 110, 85)}),
    "sandals": ("shoes", "Strappy sandals", {"tan": C(200, 150, 90), "gold": C(225, 185, 90), "black": C(45, 40, 40)}),
    "trainers": ("shoes", "Chunky trainers", {"pink": C(255, 130, 175), "white": C(248, 248, 248), "mint": C(110, 225, 190)}),
    "espadrilles": ("shoes", "Espadrilles", {"natural": C(215, 185, 135), "navy": C(40, 55, 100)}),
    "flip_flops": ("shoes", "Flip flops", {"black": C(40, 40, 40), "coral": C(245, 110, 85), "mint": C(110, 225, 190)}),
    "loafers": ("shoes", "Suede loafers", {"brown": C(140, 90, 60), "navy": C(40, 55, 100)}),
}
PRICE = {"swim": 90, "top": 120, "bottom": 100, "dress": 180, "shoes": 80}
ORDER = {"swim": -1, "shoes": 0, "bottom": 1, "dress": 2, "top": 3}  # drawn bottom-up
DEFAULT = {"female": ["tee__white", "denim_shorts__light_wash", "sneakers__white"],
           "male": ["tee__white", "denim_shorts__light_wash", "sneakers__white"]}


SWIM = {"female": "bikini", "male": "swim_trunks"}


def swim_shades():
    """Shade maps for the swimwear already drawn on each swim base (its grey pixels)."""
    from make_outfits import hsv
    for base, builds in BUILDS.items():
        for build in builds:
            b = np.asarray(Image.open(HD / base / f"base_{build}.png")).astype(float)
            h, s, v = hsv(b[..., :3])
            m = np.clip((0.2 - s) / 0.1, 0, 1) * (b[..., 3] / 255) * (v > 0.25)
            med = np.median(v[m > 0.9])
            sh = np.clip(v / med, 0.55, 1.12) * 200
            out = np.dstack([sh, sh, sh, m * 255]).round().clip(0, 255).astype(np.uint8)
            Image.fromarray(out).save(HD / base / "clothes/shade" / f"{SWIM[base]}_{build}.png")


def render(shade, cw):
    if cw[0] == "print":
        return mo.print_item(shade, cw[1], cw[2])
    return mo.print_layer(shade, colour=cw[1])


_PROTECT = {}


def protect(base, build):
    """The red wristband and the hand below it: no garment ever paints over them (image QC e2b6202 FIX 1)."""
    if (base, build) in _PROTECT:
        return _PROTECT[(base, build)]
    import cv2
    from make_outfits import hsv
    b = np.asarray(Image.open(HD / base / f"base_{build}.png")).astype(float)
    h, s, v = hsv(b[..., :3])
    op = b[..., 3] > 128
    red = ((h < 15) | (h > 345)) & (s > 0.5) & (v > 0.4) & op
    k, lab, st, _ = cv2.connectedComponentsWithStats(red.astype(np.uint8))
    out = np.zeros(op.shape, bool)
    skin = (h > 8) & (h < 45) & (s > 0.25) & (v > 0.3) & op
    for i in range(1, k):
        x, y, w, hh, area = st[i]
        if area < 2000:
            continue
        band = lab == i
        out |= cv2.dilate(band.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
        box = np.zeros(op.shape, bool)
        box[y + hh // 2:y + hh + 520, max(0, x - 80):x + w + 80] = True
        n, hl = cv2.connectedComponents((skin & box).astype(np.uint8))
        touch = cv2.dilate(band.astype(np.uint8), np.ones((15, 15), np.uint8)) > 0
        ids = [j for j in np.unique(hl[touch]) if j > 0]
        hand = np.isin(hl, ids)
        hand = cv2.morphologyEx(hand.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8)) > 0
        out |= cv2.dilate(hand.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    _PROTECT[(base, build)] = (out, op)
    return out, op


def clean(shade, base, build, garment):
    """Shade map clean-up before printing (image QC e2b6202): off the wristband and hand, no detached flecks,
    no thin slivers hanging off the body."""
    import cv2
    a = np.array(shade.convert("RGBA"))
    prot, body = protect(base, build)
    al = a[..., 3].astype(float)
    al[prot] = 0
    solid = (al > 128).astype(np.uint8)
    # thin slivers outside the body silhouette (a dark sliver off the shoulder)
    opened = cv2.morphologyEx(solid, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
    sliver = (solid > 0) & ~(cv2.dilate(opened, np.ones((5, 5), np.uint8)) > 0) & ~body
    al[sliver] = 0
    if GARMENTS[garment][0] == "top":
        # thin wedges sticking out of the straps along the shoulder tops (tank_top broad/plus white wedges,
        # gym_top plus dark sliver): in the top band of the garment, parts thinner than ~30 px go
        solid = (al > 128).astype(np.uint8)
        ys = np.nonzero(solid.any(1))[0]
        if len(ys):
            zone = np.zeros(solid.shape, bool)
            zone[ys[0]:ys[0] + 260] = True
            op2 = cv2.morphologyEx(solid, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
            thin = (solid > 0) & ~(cv2.dilate(op2, np.ones((5, 5), np.uint8)) > 0) & zone
            al[thin] = 0
    if GARMENTS[garment][0] == "bottom":
        # a narrow strip of print hanging below the hem down the thigh (boardshorts broad): near the hem,
        # parts thinner than ~41 px go; the legs themselves are far wider
        solid = (al > 128).astype(np.uint8)
        ys = np.nonzero(solid.any(1))[0]
        if len(ys):
            zone = np.zeros(solid.shape, bool)
            zone[max(ys[-1] - 320, 0):] = True
            op4 = cv2.morphologyEx(solid, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
            al[(solid > 0) & ~(cv2.dilate(op4, np.ones((5, 5), np.uint8)) > 0) & zone] = 0
    solid = (al > 128).astype(np.uint8)
    k, lab, st, _ = cv2.connectedComponentsWithStats(solid)
    if k > 2:
        big = st[1:, cv2.CC_STAT_AREA].max()
        keep_ids = [i for i in range(1, k) if st[i, cv2.CC_STAT_AREA] >= 0.03 * big]
        keep = cv2.dilate(np.isin(lab, keep_ids).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
        al[~keep] = 0
    a[..., 3] = al.round().clip(0, 255).astype(np.uint8)
    return Image.fromarray(a, "RGBA")


def job(args):
    base, build, garment, key = args
    src = HD / base / "clothes/shade" / f"{garment}_{build}.png"
    if not src.exists():
        return None
    im = render(clean(Image.open(src), base, build, garment), GARMENTS[garment][2][key])
    out = PUB / f"player/{base}/creator/clothes/{garment}__{key}_{build}.webp"
    im.resize((596, 1440), Image.LANCZOS).save(out, "WEBP", quality=88, method=6)
    return (base, build, garment, key)


def thumb(args):
    garment, key = args
    for base in ("female", "male"):
        src = HD / base / "clothes/shade" / f"{garment}_athletic.png"
        if src.exists():
            break
    im = render(Image.open(src), GARMENTS[garment][2][key])
    import cv2
    solid = (np.asarray(im)[..., 3] > 128).astype(np.uint8)
    k, lab, st, _ = cv2.connectedComponentsWithStats(solid)
    order = np.argsort(-st[1:, cv2.CC_STAT_AREA]) + 1
    if GARMENTS[garment][0] == "shoes":  # one shoe is enough and reads bigger
        keep = [order[0]]
    else:
        keep = [i for i in order if st[i, cv2.CC_STAT_AREA] > 0.05 * st[order[0], cv2.CC_STAT_AREA]]
    ys, xs = np.nonzero(np.isin(lab, keep))
    if GARMENTS[garment][0] == "shoes":
        a = np.array(im)
        a[..., 3] = np.where(np.isin(lab, keep), a[..., 3], 0)
        im = Image.fromarray(a)
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    c = im.crop(box)
    side = int(max(c.size) * 1.12)
    sq = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    sq.alpha_composite(c, ((side - c.width) // 2, (side - c.height) // 2))
    sq.resize((512, 512), Image.LANCZOS).save(PUB / f"shop/clothes/{garment}__{key}.webp", "WEBP", quality=88, method=6)


if __name__ == "__main__":
    for base in BUILDS:
        (PUB / f"player/{base}/creator/clothes").mkdir(parents=True, exist_ok=True)
    (PUB / "shop/clothes").mkdir(parents=True, exist_ok=True)
    swim_shades()
    jobs = [(b, bd, g, k) for b in BUILDS for bd in BUILDS[b] for g in GARMENTS for k in GARMENTS[g][2]]
    with Pool(6) as p:
        done = [d for d in p.map(job, jobs) if d]
        p.map(thumb, [(g, k) for g in GARMENTS for k in GARMENTS[g][2]])
    items = []
    for g, (slot, name, cws) in GARMENTS.items():
        for k, cw in cws.items():
            bases = sorted({b for b, bd, gg, kk in done if gg == g and kk == k})
            if not bases:
                continue
            printed = cw[0] == "print"
            label = (f"{cw[1].title()} {cw[2]}" if printed else k.replace("_", " ").title())
            items.append({
                "id": f"{g}__{k}", "garment": g, "slot": slot, "name": f"{name} · {label}",
                "printed": printed, "price": PRICE[slot] + (40 if printed else 0),
                "thumb": f"/art/flat/shop/clothes/{g}__{k}.webp", "bases": bases,
            })
    manifest = {
        "currency": "TOPIA",
        "pattern": "/art/flat/player/<base>/creator/clothes/<id>_<build>.webp",
        "layerOrder": ["base", "swim", "shoes", "bottom", "dress", "top", "hair"],
        "slots": {"dress": "replaces top and bottom", "top": "", "bottom": "", "shoes": ""},
        "default": DEFAULT,
        "items": items,
    }
    (PUB / "shop/outfits.json").write_text(json.dumps(manifest, indent=1, ensure_ascii=False))
    print(len(done), "layers,", len(items), "items")
