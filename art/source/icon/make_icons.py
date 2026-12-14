import os, sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
SRC = sys.argv[1]; OUT = sys.argv[2]
art = Image.open(SRC).convert("RGB")
W = art.size[0]
def save(im, path, **kw):
    p = os.path.join(OUT, path); os.makedirs(os.path.dirname(p), exist_ok=True); im.save(p, optimize=True, **kw)
def sized(n): return art.resize((n, n), Image.LANCZOS)
# Web
for n, name in [(192, "web/icon-192.png"), (512, "web/icon-512.png"), (180, "web/apple-icon.png")]:
    save(sized(n), name)
# Maskable: full-bleed already; face sits in the 80% safe circle (checked in preview)
save(sized(512), "web/icon-maskable-512.png")
# favicon.ico 16/32/48
sized(256).save(os.path.join(OUT, "web/favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])
# iOS 1024, no alpha
save(sized(1024).convert("RGB"), "ios/AppIcon-512@2x.png")
# Android adaptive. Background: the art's own gradient, rebuilt smooth from its edge colours
a = np.asarray(art.resize((64, 64), Image.LANCZOS)).astype(float)
tl, tr, bl, br = a[2, 2], a[2, 61], a[61, 2], a[61, 61]
def gradient(n):
    y, x = np.mgrid[0:n, 0:n] / (n - 1)
    g = (tl * ((1 - x) * (1 - y))[..., None] + tr * (x * (1 - y))[..., None] + bl * ((1 - x) * y)[..., None] + br * (x * y)[..., None])
    return Image.fromarray(g.clip(0, 255).astype(np.uint8))
SCALE = 0.74  # art covers the whole 72dp visible area (66.7%), face inside the 66dp circle (61%)
def foreground(n):
    s = round(n * SCALE); fg = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    piece = art.resize((s, s), Image.LANCZOS).convert("RGBA")
    m = Image.new("L", (s, s), 0); f = max(2, s // 40)
    ImageDraw.Draw(m).rectangle([f, f, s - 1 - f, s - 1 - f], fill=255)
    piece.putalpha(m.filter(ImageFilter.GaussianBlur(f / 2)))
    fg.paste(piece, ((n - s) // 2, (n - s) // 2), piece); return fg
dens = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
for d, k in dens.items():
    L, A = round(48 * k), round(108 * k)
    save(sized(L), f"android/res/mipmap-{d}/ic_launcher.png")
    r = sized(L).convert("RGBA"); m = Image.new("L", (L * 4, L * 4), 0)
    ImageDraw.Draw(m).ellipse([0, 0, L * 4 - 1, L * 4 - 1], fill=255); r.putalpha(m.resize((L, L), Image.LANCZOS))
    save(r, f"android/res/mipmap-{d}/ic_launcher_round.png")
    save(foreground(A), f"android/res/mipmap-{d}/ic_launcher_foreground.png")
    save(gradient(A), f"android/res/mipmap-{d}/ic_launcher_background.png")
xml = '''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
'''
for nm in ("ic_launcher.xml", "ic_launcher_round.xml"):
    p = os.path.join(OUT, "android/res/mipmap-anydpi-v26", nm); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, "w").write(xml)
# Play Store 512
save(sized(512), "android/play_store_512.png")
print("done")
