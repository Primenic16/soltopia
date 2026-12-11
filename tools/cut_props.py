"""Cut a ChatGPT prop sheet (props on one flat background colour) into separate transparent webp props.
Run: python3 tools/cut_props.py <sheet.png> <land>  ->  public/art/props/<land>_<n>.webp
The background colour is read from the corners; only background touching the sheet edge becomes
transparent (flood fill), so the same colour inside a prop stays. Use magenta for props with no outlines."""
import sys
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
src, land = Path(sys.argv[1]), sys.argv[2]
im = Image.open(src).convert("RGBA")
a = np.asarray(im).astype(int)
h, w = a.shape[:2]
key = np.median(np.array([a[4, 4, :3], a[4, -5, :3], a[-5, 4, :3], a[-5, -5, :3]]), axis=0)
white = np.abs(a[..., :3] - key).max(axis=2) < 60  # "white" = background-coloured

bg = np.zeros((h, w), bool)
q = deque((y, x) for y in (0, h - 1) for x in range(w) if white[y, x])
q.extend((y, x) for x in (0, w - 1) for y in range(h) if white[y, x])
for y, x in q:
    bg[y, x] = True
while q:
    y, x = q.popleft()
    for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
        if 0 <= ny < h and 0 <= nx < w and white[ny, nx] and not bg[ny, nx]:
            bg[ny, nx] = True
            q.append((ny, nx))

chroma = np.ptp(key) > 120  # a coloured key (magenta): it never appears inside a prop, so drop it everywhere
if chroma:
    bg |= np.abs(a[..., :3] - key).max(axis=2) < 110
alpha = Image.fromarray(np.where(bg, 0, 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
im.putalpha(alpha)
if chroma:  # despill: pull the key colour's tint out of the soft edge pixels
    arr = np.asarray(im).astype(float)
    edge = (np.asarray(alpha.filter(ImageFilter.MaxFilter(7))) > 0) & (np.asarray(alpha.filter(ImageFilter.MinFilter(7))) < 255)
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    spill = edge & (r > g + 30) & (b > g + 30)
    arr[..., 0] = np.where(spill, np.minimum(r, g + (r - b).clip(0) + 40), r)
    arr[..., 2] = np.where(spill, np.minimum(b, g + 20), b)
    im = Image.fromarray(arr.clip(0, 255).astype(np.uint8))

# split into blobs (connected non-background areas), drop specks
fg = np.asarray(alpha) > 40
seen = np.zeros_like(fg)
blobs = []
for y0 in range(0, h, 4):
    for x0 in range(0, w, 4):
        if fg[y0, x0] and not seen[y0, x0]:
            q = deque([(y0, x0)]); seen[y0, x0] = True
            ys, xs = [y0, y0], [x0, x0]
            n = 0
            while q:
                y, x = q.popleft(); n += 1
                ys[0] = min(ys[0], y); ys[1] = max(ys[1], y); xs[0] = min(xs[0], x); xs[1] = max(xs[1], x)
                for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                    if 0 <= ny < h and 0 <= nx < w and fg[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True; q.append((ny, nx))
            if n > 2500:
                blobs.append((ys[0], xs[0], ys[1], xs[1]))
blobs.sort(key=lambda b: (round(b[0] / (h / 5)), b[1]))
out = ROOT / "public/art/props"
out.mkdir(parents=True, exist_ok=True)
for i, (t, l, b, r) in enumerate(blobs, 1):
    p = im.crop((max(l - 4, 0), max(t - 4, 0), min(r + 5, w), min(b + 5, h)))
    p.thumbnail((360, 360), Image.LANCZOS)
    p.save(out / f"{land}_{i}.webp", "WEBP", quality=88, method=6)
    print(i, (l, t, r, b), p.size)
