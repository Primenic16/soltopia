"""Cut a flat 2D character out of its key background (magenta or green) at HD.
Run: python3 tools/cut_character.py <name> [subfolder, e.g. moods]
Reads art/characters_2d/raw/<name>.png (1024 wide, as generated) and hd_raw/<name>.png (4x upscale),
writes art/characters_2d/hd/<name>.png (full 4x, transparent) and art/characters_2d/<name>.png (2048 tall).

The background is found on the small image (flood fill from the edges at a tight tolerance, so purple
clothes on magenta survive, plus pure-key gaps between arms and legs); the mask is scaled up and only
the thin edge band is re-measured on the HD image, for smooth anti-aliased edges with no key fringe."""
import sys
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent / "art" / "characters_2d"
name = sys.argv[1]
if len(sys.argv) > 2:  # e.g. "moods": art/characters_2d/moods/{raw,hd_raw,hd}
    ROOT = ROOT / sys.argv[2]

small = np.asarray(Image.open(ROOT / "raw" / f"{name}.png").convert("RGB")).astype(int)
h, w = small.shape[:2]
key = np.median(np.array([small[3, 3], small[3, -4], small[-4, 3], small[-4, -4]]), axis=0)
d = np.abs(small - key).max(axis=2)
near = d < 52
bg = np.zeros((h, w), bool)
q = deque()
for y in range(h):
    for x in (0, w - 1):
        if near[y, x] and not bg[y, x]:
            bg[y, x] = True; q.append((y, x))
for x in range(w):
    for y in (0, h - 1):
        if near[y, x] and not bg[y, x]:
            bg[y, x] = True; q.append((y, x))
while q:
    y, x = q.popleft()
    for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
        if 0 <= ny < h and 0 <= nx < w and near[ny, nx] and not bg[ny, nx]:
            bg[ny, nx] = True; q.append((ny, nx))
bg |= d < 30
# drop specks: tiny islands of foreground inside the background
mask_small = Image.fromarray(np.where(bg, 0, 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))

hd_img = Image.open(ROOT / "hd_raw" / f"{name}.png").convert("RGB")
H, W = hd_img.height, hd_img.width
up = np.asarray(mask_small.resize((W, H), Image.BILINEAR)).astype(float) / 255.0
hd = np.asarray(hd_img).astype(float)
dh = np.abs(hd - key).max(axis=2)

band = (up > 0.02) & (up < 0.98)
band = np.asarray(Image.fromarray((band * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
soft = np.clip((dh - 40) / 70.0, 0, 1)  # how far from the key colour
alpha = np.where(up >= 0.98, 1.0, 0.0)
alpha = np.where(band, np.minimum(soft, np.clip(up * 1.6, 0, 1)), alpha)
alpha = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(float) / 255.0
alpha[up < 0.02] = 0

# despill: remove the key tint from semi-transparent / edge pixels
r, g, b = hd[..., 0], hd[..., 1], hd[..., 2]
edge = band & (alpha > 0)
if key[1] > 200 and key[0] < 80:  # green key
    g2 = np.where(edge & (g > np.maximum(r, b)), np.maximum(r, b), g)
    hd = np.stack([r, g2, b], axis=2)
elif key[2] > 200 and key[0] < 80 and key[1] < 80:  # blue key
    spill = edge & (b > np.maximum(r, g) + 20) & (r < 0.55 * b)
    hd = np.stack([r, g, np.where(spill, np.maximum(r, g) + 10, b)], axis=2)
else:  # magenta key
    m = np.minimum(r, b)
    spill = edge & (m > g + 20)
    k = np.clip((m - g - 20) / 120.0, 0, 1)
    hd = np.stack([np.where(spill, r - (r - g) * k * 0.7, r), g, np.where(spill, b - (b - g) * k * 0.7, b)], axis=2)

# green key: stray key-green specks near the outline (AI noise around hair) go transparent;
# greyish-green tint near the outline is neutralised. Real greens (lime skin, leaves, mint) are
# not pure key-green, so they stay.
if key[1] > 200 and key[0] < 80:
    r, g, b = hd[..., 0], hd[..., 1], hd[..., 2]
    zone = np.asarray(Image.fromarray(((alpha < 0.5) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(29))) > 0
    keyish = zone & (g > 100) & (r < 0.35 * g) & (b < 0.35 * g)
    alpha = np.where(keyish, 0, alpha)
    tint = zone & ~keyish & (g > np.maximum(r, b) + 25) & (np.abs(r - b) < 40)
    hd = np.stack([r, np.where(tint, np.maximum(r, b) + 4, g), b], axis=2)

out = np.dstack([hd.clip(0, 255), alpha * 255]).astype(np.uint8)
im = Image.fromarray(out)
im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
(ROOT / "hd").mkdir(exist_ok=True)
im.save(ROOT / "hd" / f"{name}.png", optimize=True)
small_out = im.resize((round(im.width * 2048 / im.height), 2048), Image.LANCZOS)
small_out.save(ROOT / f"{name}.png", optimize=True)
print(name, im.size, small_out.size)
