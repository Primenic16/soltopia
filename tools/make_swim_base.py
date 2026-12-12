"""Swim base bodies for the creator: the same 8 builds in a plain grey swimsuit (female) or swim trunks
(male), barefoot, so clothes that show skin (bikini, tank tops, flip flops, shirtless) can layer on top.

Sources: art/source/swim/raw_<base>_<build>.png, ChatGPT edits of art/source/swim/ref_<base>_<build>.png
(the build re-framed on a 960x1536 white canvas). This tool:
  1. registers each raw to its ref (scale + shift, best overlap of arms and legs),
  2. upscales x4 (Real-ESRGAN anime), keys the white out,
  3. places it on the build's own 1696x4096 canvas,
  4. rebuilds the neck from the heads' neck edges down to the shoulders (neck_graft),
and writes art/characters_2d/player/hd/creator/<base>/base_<build>.png (4K master).
recolor_player.py then makes the skin tones like it does for build_*.png.

    python3 tools/make_swim_base.py [base_build ...]
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).parent))
import recolor_player as rp  # noqa: E402

REPO = Path(__file__).resolve().parent.parent
SRC = REPO / "art" / "source" / "swim"
HD = REPO / "art" / "characters_2d" / "player" / "hd" / "creator"
ESRGAN = Path.home() / "glenalia_tools" / "realesrgan"
BUILDS = {"female": ["slim", "athletic", "curvy", "plus"], "male": ["slim", "athletic", "broad", "plus"]}


def mask(im, thr=235):
    return np.asarray(im.convert("RGB")).min(-1) < thr


def register(raw, ref):
    """Scale and shift raw onto the ref canvas; scored on the arms and legs (rows 35-85 % of the figure)."""
    R = mask(ref)
    ys = np.nonzero(R.any(1))[0]
    y0, y1 = ys[0], ys[-1]
    band = slice(int(y0 + 0.35 * (y1 - y0)), int(y0 + 0.85 * (y1 - y0)))
    q = 4  # search on a quarter-size grid, then refine
    Rs = R[::q, ::q]
    best = None
    rm = mask(raw)
    rys = np.nonzero(rm.any(1))[0]
    s0 = (y1 - y0) / (rys[-1] - rys[0])
    for s in np.arange(s0 * 0.94, s0 * 1.06, 0.005):
        sm = raw.resize((round(raw.width * s), round(raw.height * s)), Image.BILINEAR)
        M = mask(sm)
        my = np.nonzero(M.any(1))[0][0]
        for dx in range(-60, 61, 4):
            for dy in range(-16, 17, 4):
                oy = y0 - my + dy
                ox = (ref.width - sm.width) // 2 + dx
                C = np.zeros_like(R)
                ya, yb = max(0, oy), min(R.shape[0], oy + M.shape[0])
                xa, xb = max(0, ox), min(R.shape[1], ox + M.shape[1])
                C[ya:yb, xa:xb] = M[ya - oy:yb - oy, xa - ox:xb - ox]
                i = (C[band] & R[band]).sum() / max(1, (C[band] | R[band]).sum())
                if best is None or i > best[0]:
                    best = (i, s, ox, oy)
    i, s, ox, oy = best
    sm = raw.resize((round(raw.width * s), round(raw.height * s)), Image.LANCZOS)
    out = Image.new("RGB", ref.size, "white")
    out.paste(sm, (ox, oy))
    return out, i


def key_white(im, thr=232):
    a = np.asarray(im.convert("RGB")).astype(float)
    wh = (a.min(-1) >= thr).astype(np.uint8) * 255
    m = Image.fromarray(wh).copy()
    W, H = m.size
    for p in [(0, 0), (W - 1, 0), (0, H - 1), (W - 1, H - 1)]:
        if m.getpixel(p) == 255:
            ImageDraw.floodfill(m, p, 128)
    out = np.asarray(m) == 128
    band = np.asarray(Image.fromarray(out.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(7))) > 0
    edge = band & ~out
    alpha = np.where(out, 0.0, 1.0)
    d = np.clip((255 - a.min(-1)) / (255 - 180), 0, 1)
    alpha = np.where(edge, np.minimum(alpha, d), alpha)
    al = np.maximum(alpha, 1e-3)[..., None]
    rgb = np.where(edge[..., None], np.clip((a - 255 * (1 - al)) / al, 0, 255), a)
    return Image.fromarray(np.dstack([rgb, alpha * 255]).round().astype(np.uint8), "RGBA")


def neck_graft(rgba, top, edges, pad=6):
    """Replace the neck from row `top` (the heads' neck edges, widened by pad) down to the shoulder flare,
    blending into the body over the last 14 rows."""
    a = rgba.astype(float).copy()
    al = a[..., 3]

    def span(y):
        xs = np.where(al[y] > 128)[0]
        return (xs.min(), xs.max()) if len(xs) else None

    y0 = next(y for y in range(top, top + 200) if span(y))
    w0 = span(y0 + 12)[1] - span(y0 + 12)[0]
    r1 = next(y for y in range(y0 + 12, y0 + 200) if span(y)[1] - span(y)[0] > w0 * 1.35) - 2
    bl, br = span(r1)
    cx = (bl + br) // 2
    col = np.median(a[r1 + 5:r1 + 25, cx - 20:cx + 20, :3].reshape(-1, 3), 0)
    eL, eR = edges[0] - pad, edges[1] + pad
    xx = np.arange(a.shape[1])
    for y in range(min(top, y0), r1 + 1):
        t = (y - top) / max(1, r1 - top)
        t = min(max(t, 0), 1)
        s = t * t * (3 - 2 * t)
        L = (1 - s) * eL + s * bl
        R = (1 - s) * eR + s * br
        cov = np.clip(np.minimum(xx - L + 0.5, R - xx + 0.5), 0, 1) * (y >= top)
        k = np.clip((y - (r1 - 14)) / 14, 0, 1)
        oa = al[y] / 255
        na = cov * (1 - k) + np.maximum(cov, oa) * k
        solid = oa > 0.92
        rgb = np.where(solid[:, None], col[None, :] * (1 - k) + a[y, :, :3] * k, col[None, :])
        rgb = np.where((cov[:, None] > 0) | solid[:, None], rgb, a[y, :, :3])
        a[y, :, :3] = rgb
        a[y, :, 3] = na * 255
    return a.round().clip(0, 255).astype(np.uint8)


def esrgan(im):
    with tempfile.TemporaryDirectory() as d:
        i, o = Path(d) / "i.png", Path(d) / "o.png"
        im.save(i)
        subprocess.run(["./realesrgan-ncnn-vulkan", "-i", str(i), "-o", str(o), "-n", "realesrgan-x4plus-anime"],
                       cwd=ESRGAN, check=True, capture_output=True)
        return Image.open(o).convert("RGB").copy()


def make(base, build, meta):
    raw = Image.open(SRC / f"raw_{base}_{build}.png").convert("RGB")
    ref = Image.open(SRC / f"ref_{base}_{build}.png").convert("RGB")
    reg, iou = register(raw, ref)
    reg.save(SRC / f"reg_{base}_{build}.png")  # the swim body on the ref canvas: the template for outfits
    k = key_white(esrgan(reg))
    m = meta[f"{base}_{build}"]
    sc = 1 / (m["s"] * 4)
    big = k.resize((round(k.width * sc), round(k.height * sc)), Image.LANCZOS)
    ox = round(m["bb"][0] - m["x"] / m["s"])
    oy = round(m["bb"][1] - m["y"] / m["s"])
    out = Image.new("RGBA", (1696, 4096), (0, 0, 0, 0))
    out.alpha_composite(big.crop((max(0, -ox), max(0, -oy), big.width, big.height)), (max(0, ox), max(0, oy)))
    g = neck_graft(np.asarray(out), rp.NECK[base]["top"], rp.head_neck_edges(base), pad=6 if base == "female" else 0)
    Image.fromarray(g).save(HD / base / f"base_{build}.png")
    return iou


if __name__ == "__main__":
    meta = json.loads((SRC / "meta.json").read_text())
    todo = sys.argv[1:] or [f"{b}_{x}" for b, xs in BUILDS.items() for x in xs]
    for t in todo:
        base, build = t.split("_", 1)
        print(t, "overlap %.3f" % make(base, build, meta), flush=True)
