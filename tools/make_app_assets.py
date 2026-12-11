"""Store app icon + splash sources from the official logo 67 (4K transparent cut).

Writes assets/ for `npx capacitor-assets generate` (free, local):
  icon-only.png        1024 square: logo on the splash purple (iOS + legacy Android)
  icon-foreground.png  1024 transparent: logo inside the adaptive-icon safe zone (66%)
  icon-background.png  1024: splash purple radial
  splash.png / splash-dark.png  2732 square: logo centred on the splash purple
Also writes the white status-bar icon android/.../drawable-*/ic_stat_soltopia.png (daily Rival reminder).
The purple matches .splash in src/app/globals.css (#7b3cf0 -> #4c1d95 -> #2a0f5c).
Usage: python3 tools/make_app_assets.py
"""
from pathlib import Path
from PIL import Image, ImageDraw
import math

ROOT = Path(__file__).resolve().parent.parent
LOGO = ROOT / "art/source/logo/final_4k/logo_67_4k_transparent.png"
OUT = ROOT / "assets"
STOPS = [(0.0, (0x7B, 0x3C, 0xF0)), (0.55, (0x4C, 0x1D, 0x95)), (1.0, (0x2A, 0x0F, 0x5C))]


def lerp(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def radial(size):
    # 120% x 90% ellipse at 50% 42%, like the web splash; rendered small then scaled (smooth anyway).
    n = 256
    im = Image.new("RGB", (n, n))
    px = im.load()
    cx, cy, rx, ry = n * 0.5, n * 0.42, n * 1.2 / 2 * 1.0, n * 0.9 / 2 * 1.0
    for y in range(n):
        for x in range(n):
            d = min(1.0, math.hypot((x - cx) / rx, (y - cy) / ry))
            for (t0, c0), (t1, c1) in zip(STOPS, STOPS[1:]):
                if d <= t1:
                    px[x, y] = lerp(c0, c1, (d - t0) / (t1 - t0))
                    break
    return im.resize((size, size), Image.BICUBIC)


def fit(logo, box):
    w, h = logo.size
    s = min(box / w, box / h)
    return logo.resize((round(w * s), round(h * s)), Image.LANCZOS)


def place(canvas, logo, box):
    l = fit(logo, box)
    canvas.paste(l, ((canvas.width - l.width) // 2, (canvas.height - l.height) // 2), l)
    return canvas


def notification_icon(logo):
    """Android status-bar icon: white sun coin with the logo's wave cut through it, on transparent.
    (Status-bar icons must be a flat white silhouette, so this is drawn rather than cut from the logo.)"""
    n = 512
    m = Image.new("L", (n, n), 0)
    d = ImageDraw.Draw(m)
    d.ellipse((24, 24, n - 24, n - 24), fill=255)
    yc = lambda x: n * 0.56 + math.sin(x / n * 2 * math.pi * 1.1 + 0.6) * n * 0.07
    xs = range(-10, n + 11, 2)
    half = n * 0.045
    band = [(x, yc(x) - half) for x in xs] + [(x, yc(x) + half) for x in reversed(xs)]
    d.polygon(band, fill=0)
    res = ROOT / "android/app/src/main/res"
    if not res.exists():
        return
    for dens, px in {"mdpi": 24, "hdpi": 36, "xhdpi": 48, "xxhdpi": 72, "xxxhdpi": 96}.items():
        a = m.resize((px, px), Image.LANCZOS)
        icon = Image.new("RGBA", (px, px), (255, 255, 255, 0))
        icon.putalpha(a)
        out = res / f"drawable-{dens}"
        out.mkdir(exist_ok=True)
        icon.save(out / "ic_stat_soltopia.png")


def main():
    OUT.mkdir(exist_ok=True)
    logo = Image.open(LOGO).convert("RGBA")
    place(radial(1024), logo, 880).save(OUT / "icon-only.png")
    place(Image.new("RGBA", (1024, 1024), (0, 0, 0, 0)), logo, 640).save(OUT / "icon-foreground.png")
    radial(1024).save(OUT / "icon-background.png")
    sp = place(radial(2732), logo, 1300)
    sp.save(OUT / "splash.png")
    sp.save(OUT / "splash-dark.png")
    notification_icon(logo)
    print("wrote", sorted(p.name for p in OUT.iterdir()))


if __name__ == "__main__":
    main()
