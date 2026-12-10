#!/usr/bin/env python3
"""QC pack for Soltopia world backgrounds (ChatGPT art).

Usage:
  python3 tools/qc_world.py <image> [--kind scene|path] [--world N] [--out DIR]

--kind and --world are guessed from the file name (world3_mf_scene.png) or the
aspect ratio when left out. Writes a QC pack to ~/Downloads/soltopia_qc/<stem>/:

  report.md / report.json  numbers + automatic flags (indicative; a human/Claude
                           still looks at every crop)
  01_overview.png          image with the zones drawn on (scene: phone-safe middle
                           60%, calm lower third, mentor spot; path: centre column,
                           busyness strip) and the zoom grid labels
  02_seam_stack.png        PATH: image stacked 2x, join marked
  02b_seam_zoom.png        PATH: the join band at 3x, with the edges side by side
  03_style_compare.png     image | app_island_look | mentor sheet
  04_palette.png           dominant colours + game and mentor colour presence
  05_zoom_NN.png           zoom crops (2x2 per sheet), labels match 01_overview
  seam_fixed.png + 02c     PATH with --fix-seam PX: cross-faded tileable copy (QC folder only)

Pillow + numpy only. Never edits or deletes the source image.
"""
import argparse, json, re, sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

REFS = Path.home() / "Downloads" / "soltopia_worlds_brief" / "refs"
QC_ROOT = Path.home() / "Downloads" / "soltopia_qc"
APP_LOOK = REFS / "app_island_look.png"
STYLE_LOCK = REFS / "00_nathalie_style_lock_sheet.png"
MENTORS = {
    1: ("Ellie", "01_ellie_sheet.png", "art market", "purple, mint, sunny yellow, white"),
    2: ("Bernie", "02_bernie_sheet.png", "lifeguard beach", "red, yellow, white, turquoise"),
    3: ("Ali", "03_ali_sheet.png", "harbour fish market", "blue, white, straw yellow, tan"),
    4: ("Kim", "04_kim_sheet.png", "architect studio", "cream, purple, gold, denim blue"),
    5: ("Paul", "05_paul_sheet.png", "chess garden", "black, white, purple, gold"),
    6: ("Ravi", "06_ravi_sheet.png", "neon tech district", "black, purple, mint, white"),
}
GAME = {
    "ink #1c1030": (0x1C, 0x10, 0x30),
    "purple #9945ff": (0x99, 0x45, 0xFF),
    "lilac #b8a2ff": (0xB8, 0xA2, 0xFF),
    "lilac-pale #efe8ff": (0xEF, 0xE8, 0xFF),
    "mint #14f195": (0x14, 0xF1, 0x95),
    "sky #4fb8ff": (0x4F, 0xB8, 0xFF),
    "cream #fffaf0": (0xFF, 0xFA, 0xF0),
}
MIN_LONG = 1500          # below this the image needs the Real-ESRGAN x4 upscale
EDGE_T = 40              # gradient magnitude that counts as an "edge" pixel
NEAR = 55                # RGB distance that counts as "this colour"
YELLOW, RED, MINT, PURPLE = (255, 210, 0), (255, 40, 60), (20, 241, 149), (153, 69, 255)


def font(size):
    for f in ("/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/System/Library/Fonts/Helvetica.ttc",
              "C:/Windows/Fonts/arialbd.ttf"):
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            pass
    return ImageFont.load_default(size=size)


def lum(a):
    return a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114


def edge_map(a):
    """Boolean map of edge pixels (simple gradient, no scipy)."""
    L = lum(a.astype(np.float32))
    gx = np.zeros_like(L); gy = np.zeros_like(L)
    gx[:, 1:-1] = L[:, 2:] - L[:, :-2]
    gy[1:-1, :] = L[2:, :] - L[:-2, :]
    return np.hypot(gx, gy) > EDGE_T


def norm_work(im, long=1024):
    """Work on a fixed-size copy so numbers compare across image sizes."""
    s = long / max(im.size)
    return im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS) if s < 1 else im.copy()


def region_stats(a, e, x0, x1, y0, y1):
    h, w = e.shape
    xs, xe, ys, ye = int(x0 * w), int(x1 * w), int(y0 * h), int(y1 * h)
    sub, ea = a[ys:ye, xs:xe].astype(np.float32), e[ys:ye, xs:xe]
    L = lum(sub)
    return {"edge_density": round(float(ea.mean()), 4), "brightness": round(float(L.mean()), 1),
            "brightness_sd": round(float(L.std()), 1)}


def outline_stats(a):
    """Dark-line colour and typical line thickness (median run length of dark pixels)."""
    L = lum(a.astype(np.float32))
    dark = L < 70
    frac = float(dark.mean())
    col = tuple(int(v) for v in np.median(a[dark], axis=0)) if dark.sum() > 50 else None
    runs = []
    for m in (dark, dark.T):
        for row in m[:: max(1, m.shape[0] // 300)]:
            d = np.diff(np.concatenate(([0], row.astype(np.int8), [0])))
            st, en = np.where(d == 1)[0], np.where(d == -1)[0]
            r = en - st
            runs.extend(r[(r >= 1) & (r <= 40)].tolist())
    thick = float(np.median(runs)) if runs else 0.0
    return {"dark_fraction": round(frac, 4), "line_colour": col,
            "line_colour_dist_to_ink": round(float(np.linalg.norm(np.array(col) - GAME["ink #1c1030"])), 1) if col else None,
            "line_px_at_1024": round(thick, 1)}


def flatness(a):
    """Share of pixels in near-flat colour areas (cel style is high, painterly is low)."""
    L = lum(a.astype(np.float32))
    g = np.abs(np.diff(L, axis=1))[:-1, :] + np.abs(np.diff(L, axis=0))[:, :-1]
    return round(float((g < 3).mean()), 3)


def presence(a, rgb):
    d = np.linalg.norm(a.reshape(-1, 3).astype(np.int32) - np.array(rgb), axis=1)
    return round(float((d < NEAR).mean()) * 100, 2)


def dominant(im, n=12):
    q = im.convert("RGB").resize((256, round(256 * im.height / im.width))).quantize(colors=n, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()[: n * 3]
    counts = sorted(q.getcolors(), reverse=True)
    tot = sum(c for c, _ in counts)
    return [(tuple(pal[i * 3: i * 3 + 3]), c / tot) for c, i in counts]


def mentor_colours(sheet, n=8):
    """Main colours of the mentor sheet, minus the sheet background (corner colour)."""
    a = np.asarray(sheet.convert("RGB"))
    bg = np.median(np.concatenate([a[:8, :8].reshape(-1, 3), a[:8, -8:].reshape(-1, 3)]), axis=0)
    out = []
    for c, f in dominant(sheet, 14):
        if np.linalg.norm(np.array(c) - bg) < 40 or lum(np.array([c], float))[0] < 45 or f < 0.01:
            continue
        if all(np.linalg.norm(np.array(c) - np.array(o)) > 45 for o, _ in out):
            out.append((c, f))
    return out[:n]


def fit_h(im, h):
    return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)


def label(img, text, xy=(10, 8), size=28, fill=(255, 255, 255), bg=(28, 16, 48)):
    d = ImageDraw.Draw(img)
    f = font(size)
    l, t, r, b = d.textbbox(xy, text, font=f)
    d.rectangle((l - 6, t - 4, r + 6, b + 4), fill=bg)
    d.text(xy, text, font=f, fill=fill)


def guess(path, im, kind, world):
    m = re.search(r"world(\d)", path.stem)
    if world is None and m:
        world = int(m.group(1))
    if kind is None:
        kind = "path" if "path" in path.stem else "scene" if "scene" in path.stem else ("path" if im.height > im.width else "scene")
    return kind, world


def zoom_grid(im, kind):
    cols, rows = (4, 6) if im.height > im.width else (6, 4)
    tw, th = im.width / cols, im.height / rows
    zoom = max(1.0, min(3.0, 700 / max(tw, th)))
    tiles = []
    for r in range(rows):
        for c in range(cols):
            ox, oy = tw * 0.08, th * 0.08          # small overlap so nothing hides on a cut
            box = (int(max(0, c * tw - ox)), int(max(0, r * th - oy)),
                   int(min(im.width, (c + 1) * tw + ox)), int(min(im.height, (r + 1) * th + oy)))
            tiles.append((f"{chr(65 + c)}{r + 1}", box, (c, r)))
    return tiles, zoom, (cols, rows, tw, th)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("image")
    ap.add_argument("--kind", choices=["scene", "path"])
    ap.add_argument("--world", type=int, choices=range(1, 7))
    ap.add_argument("--out")
    ap.add_argument("--fix-seam", type=int, metavar="PX",
                    help="path only: also write seam_fixed.png, a cross-faded tileable copy (PX ~ 3-6%% of height)")
    args = ap.parse_args()

    src = Path(args.image).expanduser()
    im0 = Image.open(src)
    info = {"file": str(src), "format": im0.format, "mode": im0.mode, "size": list(im0.size)}
    if im0.mode in ("RGBA", "LA", "P") and "A" in im0.convert("RGBA").getbands():
        alpha = np.asarray(im0.convert("RGBA"))[..., 3]
        info["has_transparency"] = bool((alpha < 250).any())
    im = im0.convert("RGB")
    kind, world = guess(src, im, args.kind, args.world)
    out = Path(args.out).expanduser() if args.out else QC_ROOT / src.stem
    out.mkdir(parents=True, exist_ok=True)

    flags, rep = [], {"kind": kind, "world": world, **info}
    W, H = im.size
    want = 3 / 2 if kind == "scene" else 2 / 3
    ratio = W / H
    rep["aspect"] = round(ratio, 4)
    rep["aspect_target"] = "3:2" if kind == "scene" else "2:3"
    if abs(ratio - want) / want > 0.02:
        flags.append(f"ASPECT: {W}x{H} is {ratio:.3f}, wanted {rep['aspect_target']} ({want:.3f}). Crop or regenerate.")
    if max(W, H) < MIN_LONG:
        flags.append(f"SIZE: long side {max(W, H)} px < {MIN_LONG}. Upscale x4 before use: "
                     f"cd ~/glenalia_tools/realesrgan && ./realesrgan-ncnn-vulkan -i <in> -o <out> -n realesrgan-x4plus-anime")
    if info.get("has_transparency"):
        flags.append("ALPHA: image has transparent pixels; a background must be fully opaque.")

    work = norm_work(im)
    a = np.asarray(work)
    e = edge_map(a)
    rep["whole"] = region_stats(a, e, 0, 1, 0, 1)
    rep["outline"] = outline_stats(a)
    rep["flatness"] = flatness(a)

    # ---- baselines from the references (same measure, same work size) ----
    base = {}
    for name, p in (("app_island_look", APP_LOOK), ("style_lock", STYLE_LOCK)):
        if p.exists():
            ra = np.asarray(norm_work(Image.open(p).convert("RGB")))
            base[name] = {"outline": outline_stats(ra), "flatness": flatness(ra)}
    sheet = None
    if world in MENTORS:
        mp = REFS / MENTORS[world][1]
        if mp.exists():
            sheet = Image.open(mp).convert("RGB")
            sa = np.asarray(norm_work(sheet))
            base["mentor_sheet"] = {"outline": outline_stats(sa), "flatness": flatness(sa)}
    rep["baselines"] = base
    ol = rep["outline"]
    if ol["line_colour_dist_to_ink"] is not None and ol["line_colour_dist_to_ink"] > 70:
        flags.append(f"OUTLINE COLOUR: dark lines average {ol['line_colour']}, far from ink #1c1030 (dist {ol['line_colour_dist_to_ink']}). Check: black or brown outlines = style drift.")
    if "mentor_sheet" in base:
        ref_t = base["mentor_sheet"]["outline"]["line_px_at_1024"]
        if ref_t and ol["line_px_at_1024"] and not (0.5 * ref_t <= ol["line_px_at_1024"] <= 2.0 * ref_t):
            flags.append(f"LINE WEIGHT: about {ol['line_px_at_1024']} px vs mentor sheet {ref_t} px (at 1024 px). Look: too thin or too heavy?")
    if ol["dark_fraction"] < 0.01:
        flags.append("OUTLINES: almost no dark line pixels. Painterly / no-outline style? Compare with the sheets.")
    ref_flat = [b["flatness"] for b in base.values()]
    if ref_flat and rep["flatness"] < min(ref_flat) - 0.12:
        flags.append(f"FLATNESS: {rep['flatness']} vs refs {ref_flat}. Many soft gradients: painterly or 3D drift?")

    # ---- overview canvas ----
    ov = im.copy()
    d = ImageDraw.Draw(ov, "RGBA")
    lw = max(3, W // 300)

    if kind == "scene":
        x0, x1 = 0.2, 0.8
        d.rectangle((0, 0, int(W * x0), H), fill=(0, 0, 0, 90))
        d.rectangle((int(W * x1), 0, W, H), fill=(0, 0, 0, 90))
        d.rectangle((int(W * x0), 0, int(W * x1), H), outline=YELLOW, width=lw)
        d.rectangle((0, int(H * 2 / 3), W, H), fill=(20, 241, 149, 50), outline=MINT, width=lw)
        mx = (0.27, 0.45, 0.40, 0.92)   # mentor spot: left of centre, feet in the lower third
        d.rectangle((int(W * mx[0]), int(H * mx[1]), int(W * mx[2]), int(H * mx[3])), outline=PURPLE, width=lw)
        label(ov, "phone-safe middle 60%", (int(W * x0) + 12, 12), size=max(18, W // 60))
        label(ov, "calm lower third", (12, int(H * 2 / 3) + 12), size=max(18, W // 60))
        label(ov, "mentor spot", (int(W * mx[0]) + 8, int(H * mx[1]) + 8), size=max(16, W // 70))
        mid = region_stats(a, e, x0, x1, 0, 2 / 3)
        sides = region_stats(a, e, 0, x0, 0, 2 / 3)
        low = region_stats(a, e, 0, 1, 2 / 3, 1)
        top = region_stats(a, e, 0, 1, 0, 2 / 3)
        spot = region_stats(a, e, *mx)
        rep["scene"] = {"middle60_upper": mid, "left_side_upper": sides, "lower_third": low,
                        "upper_two_thirds": top, "mentor_spot": spot}
        if low["edge_density"] > 0.8 * top["edge_density"]:
            flags.append(f"LOWER THIRD BUSY: edge density {low['edge_density']} vs upper {top['edge_density']}. Buttons and bubbles sit there.")
        if spot["edge_density"] > 1.1 * rep["whole"]["edge_density"]:
            flags.append(f"MENTOR SPOT BUSY: edge density {spot['edge_density']} vs whole {rep['whole']['edge_density']}. Is there room for the mentor left of centre?")
        if mid["edge_density"] < 0.8 * sides["edge_density"]:
            flags.append("SUBJECT OFF-CENTRE: the sides are busier than the middle 60%. Main subject may be cropped on phones.")
    else:
        cx0, cx1 = 0.25, 0.75
        d.rectangle((int(W * cx0), 0, int(W * cx1), H), outline=YELLOW, width=lw)
        label(ov, "centre column 50%", (int(W * cx0) + 12, 12), size=max(18, W // 40))
        cen = region_stats(a, e, cx0, cx1, 0, 1)
        sid_l = region_stats(a, e, 0, cx0, 0, 1)
        sid_r = region_stats(a, e, cx1, 1, 0, 1)
        side_ed = (sid_l["edge_density"] + sid_r["edge_density"]) / 2
        # busyness strip: centre column in 12 bands
        bands = []
        for i in range(12):
            s = region_stats(a, e, cx0, cx1, i / 12, (i + 1) / 12)
            bands.append(s)
            busy = s["edge_density"] > max(0.08, 1.5 * cen["edge_density"])
            if busy:
                d.rectangle((int(W * cx0), int(H * i / 12), int(W * cx1), int(H * (i + 1) / 12)), fill=(255, 40, 60, 60))
        rep["path"] = {"centre": cen, "left_edge": sid_l, "right_edge": sid_r, "centre_bands": bands}
        if cen["edge_density"] > 0.6 * side_ed:
            flags.append(f"CENTRE BUSY: centre edge density {cen['edge_density']} vs edges {round(side_ed, 4)}. Mission stops need a calm column.")
        hot = [i + 1 for i, s in enumerate(bands) if s["edge_density"] > max(0.08, 1.5 * cen["edge_density"])]
        if hot:
            flags.append(f"CENTRE HOT SPOTS (bands of 12, top=1): {hot}, shown red on 01_overview.")
        if cen["brightness"] < 110 and world != 6:
            flags.append(f"CENTRE DARK: mean brightness {cen['brightness']}. Dark labels may not read (World 6 is the only dark world).")
        if world == 6 and cen["brightness"] > 150:
            flags.append(f"CENTRE LIGHT for World 6: brightness {cen['brightness']}; light labels need a darker walkway.")

        # ---- seam test ----
        A = np.asarray(im).astype(np.float32)
        k = max(2, H // 400)
        top_rows, bot_rows = A[:k].mean(0), A[-k:].mean(0)
        seam = float(np.abs(top_rows - bot_rows).mean())
        step = np.abs(np.diff(A, axis=0)).mean(axis=(1, 2))
        base_step = float(np.median(step))
        p95 = float(np.percentile(step, 95))
        # where along the width does the join break?
        colerr = np.abs(top_rows - bot_rows).mean(1)
        seg = np.array_split(colerr, 10)
        seg_err = [round(float(s.mean()), 1) for s in seg]
        # edge simplicity: busyness of top/bottom 6% bands
        top_b = region_stats(a, e, 0, 1, 0, 0.06)
        bot_b = region_stats(a, e, 0, 1, 0.94, 1)
        rep["seam"] = {"mean_abs_diff_top_vs_bottom": round(seam, 2), "typical_row_step": round(base_step, 2),
                       "row_step_p95": round(p95, 2), "ratio_to_typical": round(seam / max(base_step, 0.5), 1),
                       "error_by_tenth_of_width": seg_err, "top_band": top_b, "bottom_band": bot_b}
        if seam > max(12, 3 * p95):
            flags.append(f"SEAM: top/bottom rows differ by {seam:.1f} (typical row step {base_step:.1f}, p95 {p95:.1f}). The repeat will show a hard line. Worst tenths of width: {seg_err}.")
        elif seam > max(6, p95):
            flags.append(f"SEAM (soft): diff {seam:.1f} vs p95 row step {p95:.1f}. Look at 02b_seam_zoom; a 40-80 px cross-fade may hide it.")
        if max(top_b["edge_density"], bot_b["edge_density"]) > 1.3 * rep["whole"]["edge_density"]:
            flags.append("SEAM EDGES BUSY: top or bottom band is busier than the image. The brief asks for simple ground/water at both edges.")

        # stacked 2x
        sh = 1400
        small = fit_h(im, sh // 2)
        st = Image.new("RGB", (small.width, small.height * 2))
        st.paste(small, (0, 0)); st.paste(small, (0, small.height))
        sd = ImageDraw.Draw(st)
        for x in range(0, st.width, 24):
            sd.line((x, small.height, x + 12, small.height), fill=RED, width=3)
        label(st, "join", (8, small.height + 6), size=22, bg=(200, 30, 50))
        st.save(out / "02_seam_stack.png")
        # zoom on the join: bottom band of image above top band
        band = max(60, H // 12)
        jz = Image.new("RGB", (W, band * 2))
        jz.paste(im.crop((0, H - band, W, H)), (0, 0))
        jz.paste(im.crop((0, 0, W, band)), (0, band))
        z = 3 if W <= 1200 else 2
        jz = jz.resize((jz.width * z, jz.height * z), Image.NEAREST)
        jd = ImageDraw.Draw(jz)
        for x in range(0, jz.width, 30):
            jd.line((x, band * z, x + 15, band * z), fill=RED, width=3)
        # split into two halves side by side vertically so it stays viewable
        half = jz.width // 2
        two = Image.new("RGB", (half, jz.height * 2 + 20), (28, 16, 48))
        two.paste(jz.crop((0, 0, half, jz.height)), (0, 0))
        two.paste(jz.crop((half, 0, jz.width, jz.height)), (0, jz.height + 20))
        label(two, "left half: bottom edge above / top edge below", (8, 6), size=22)
        label(two, "right half", (8, jz.height + 26), size=22)
        two.save(out / "02b_seam_zoom.png")

        if args.fix_seam:
            # Cross-fade the bottom band into the top band. Output is b px shorter and
            # tiles with continuous pixels. Works when both edges are simple ground/water;
            # objects inside the band will ghost, so check 02c by eye.
            b = int(args.fix_seam)
            t = np.linspace(0, 1, b, endpoint=False)[:, None, None]
            fixed = A[: H - b].copy()
            fixed[:b] = (1 - t) * A[H - b:] + t * A[:b]
            fim = Image.fromarray(np.clip(fixed, 0, 255).astype(np.uint8))
            fim.save(out / "seam_fixed.png")
            fs_ = fit_h(fim, sh // 2)
            st2 = Image.new("RGB", (fs_.width, fs_.height * 2))
            st2.paste(fs_, (0, 0)); st2.paste(fs_, (0, fs_.height))
            label(st2, f"seam_fixed ({b}px cross-fade), stacked 2x", (8, 6), size=22)
            st2.save(out / "02c_seam_fixed_stack.png")
            rep["seam"]["fixed_copy"] = f"seam_fixed.png ({W}x{H - b}); source untouched"

    # zoom grid labels on the overview
    tiles, zoom, (cols, rows, tw, th) = zoom_grid(im, kind)
    fs = max(16, int(min(tw, th) / 7))
    for c in range(1, cols):
        d.line((int(c * tw), 0, int(c * tw), H), fill=(255, 255, 255, 110), width=max(1, lw // 2))
    for r in range(1, rows):
        d.line((0, int(r * th), W, int(r * th)), fill=(255, 255, 255, 110), width=max(1, lw // 2))
    for name, box, (c, r) in tiles:
        d.text((int(c * tw) + 6, int((r + 1) * th) - fs - 6), name, font=font(fs), fill=(255, 255, 255, 230),
               stroke_width=2, stroke_fill=(28, 16, 48, 255))
    fit_h(ov, min(H, 1600)).save(out / "01_overview.png")

    # zoom sheets: 2x2 per sheet
    crops = []
    for name, box, _ in tiles:
        c = im.crop(box)
        c = c.resize((round(c.width * zoom), round(c.height * zoom)), Image.LANCZOS)
        label(c, name, size=26)
        crops.append(c)
    cw = max(c.width for c in crops); ch = max(c.height for c in crops)
    for i in range(0, len(crops), 4):
        sheet_im = Image.new("RGB", (cw * 2 + 10, ch * 2 + 10), (28, 16, 48))
        for j, c in enumerate(crops[i:i + 4]):
            sheet_im.paste(c, ((j % 2) * (cw + 10), (j // 2) * (ch + 10)))
        sheet_im.save(out / f"05_zoom_{i // 4 + 1:02d}.png")
    rep["zoom"] = {"grid": f"{cols}x{rows}", "factor": round(zoom, 2), "sheets": (len(crops) + 3) // 4}

    # style compare
    h = 900
    panels = [("this image", fit_h(im, h))]
    if APP_LOOK.exists():
        panels.append(("app_island_look (game today)", fit_h(Image.open(APP_LOOK).convert("RGB"), h)))
    if sheet is not None:
        panels.append((f"{MENTORS[world][0]} sheet", fit_h(sheet, h)))
    elif STYLE_LOCK.exists():
        panels.append(("Nathalie style lock", fit_h(Image.open(STYLE_LOCK).convert("RGB"), h)))
    tot = sum(p.width for _, p in panels) + 16 * (len(panels) - 1)
    cmp_im = Image.new("RGB", (tot, h), (28, 16, 48))
    x = 0
    for name, p in panels:
        label(p, name, size=26)
        cmp_im.paste(p, (x, 0)); x += p.width + 16
    cmp_im.save(out / "03_style_compare.png")

    # palette
    dom = dominant(im)
    gp = {k: presence(a, v) for k, v in GAME.items()}
    rep["palette"] = {"dominant": [{"rgb": "#%02x%02x%02x" % c, "share": round(f * 100, 1)} for c, f in dom],
                      "game_colours_pct": gp}
    accents = [k for k in ("purple #9945ff", "mint #14f195", "sky #4fb8ff") if gp[k] >= 0.3]
    if not accents:
        flags.append("PALETTE: none of purple / mint / sky blue shows up as an accent (each < 0.3% of pixels).")
    mc = []
    if sheet is not None:
        mc = mentor_colours(sheet)
        rep["palette"]["mentor_colours_pct"] = {"#%02x%02x%02x" % c: presence(a, c) for c, _ in mc}
        rep["palette"]["mentor_colours_named"] = MENTORS[world][3]
        missing = [k for k, v in rep["palette"]["mentor_colours_pct"].items() if v < 0.2]
        if len(missing) > len(mc) / 2:
            flags.append(f"MENTOR COLOURS: {len(missing)}/{len(mc)} of {MENTORS[world][0]}'s sheet colours are nearly absent ({', '.join(missing)}). Wanted: {MENTORS[world][3]}.")
    sw = 90
    pal_rows = [("dominant colours (share %)", [(c, f"{f * 100:.0f}%") for c, f in dom]),
                ("game colours (presence %)", [(v, f"{gp[k]:.1f}%") for k, v in GAME.items()])]
    if mc:
        pal_rows.append((f"{MENTORS[world][0]} sheet colours (presence %)",
                         [(c, f"{rep['palette']['mentor_colours_pct']['#%02x%02x%02x' % c]:.1f}%") for c, _ in mc]))
    pw = 40 + sw * max(len(r[1]) for r in pal_rows)
    pim = Image.new("RGB", (pw, 60 + len(pal_rows) * (sw + 90)), (255, 250, 240))
    pd = ImageDraw.Draw(pim)
    y = 16
    for title, items in pal_rows:
        pd.text((20, y), title, font=font(24), fill=(28, 16, 48)); y += 36
        for i, (c, t) in enumerate(items):
            pd.rectangle((20 + i * sw, y, 20 + i * sw + sw - 8, y + sw - 8), fill=tuple(c), outline=(28, 16, 48), width=2)
            pd.text((22 + i * sw, y + sw - 2), t, font=font(18), fill=(28, 16, 48))
        y += sw + 54
    pim.save(out / "04_palette.png")

    rep["auto_flags"] = flags
    (out / "report.json").write_text(json.dumps(rep, indent=2, default=str))
    md = [f"# QC pack: {src.name}", "",
          f"- kind: **{kind}**, world: **{world}** ({MENTORS[world][0] + ', ' + MENTORS[world][2] if world in MENTORS else 'unknown'})",
          f"- size: {W}x{H} ({rep['aspect']} vs {rep['aspect_target']}), {info['format']} {info['mode']}",
          f"- outline: line colour {ol['line_colour']} (dist to ink {ol['line_colour_dist_to_ink']}), ~{ol['line_px_at_1024']} px thick at 1024; flatness {rep['flatness']}",
          f"- references: " + "; ".join(f"{k}: line {v['outline']['line_px_at_1024']} px, flatness {v['flatness']}" for k, v in base.items()),
          "", "## Automatic flags (indicative, confirm by eye)", ""]
    md += [f"- {f}" for f in flags] or ["- none"]
    md += ["", "## Files", "", "- 01_overview.png: zones + zoom grid labels",
           "- 02_seam_stack.png / 02b_seam_zoom.png: path repeat" if kind == "path" else "- (seam test is for path images only)",
           "- 03_style_compare.png, 04_palette.png", f"- 05_zoom_01..{rep['zoom']['sheets']:02d}.png: {rep['zoom']['grid']} grid at {rep['zoom']['factor']}x",
           "", "## By eye (see docs/qc/QC_WORLDS_STANDARD.md)", "",
           "- [ ] people / animals / characters", "- [ ] text, letters, numbers, logos (signs, boards, screens, boat hulls, crates)",
           "- [ ] melted / mushy props, merged objects, broken perspective, smudges, warped repeats",
           "- [ ] outline weight + flat colour + one shadow tone vs sheets", "- [ ] mentor colours and props", "- [ ] crypto touches: pay pads, coin tokens, shape-only holo boards"]
    (out / "report.md").write_text("\n".join(md) + "\n")
    print(f"QC pack: {out}")
    print(f"{kind} world={world} {W}x{H}")
    for f in flags:
        print(" FLAG", f)
    if not flags:
        print(" no automatic flags")


if __name__ == "__main__":
    sys.exit(main())
