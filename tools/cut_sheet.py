"""Cut a character sheet (full body on the left, 5 expressions stacked on the right,
transparent background) into app files and HD 4x copies.

usage: python3 tools/cut_sheet.py <sheet> <name> <expr1,expr2,...> [x0] [--hd]   (--hd: sheet already 4K, no upscale)

Writes public/art/v2/<name>/{full,face,<expr>}.webp, art/source/<name>_hd/*.webp and
~/Downloads/soltopia_<name>_hd/*.png. Needs Real-ESRGAN at ~/glenalia_tools/realesrgan.
The face icon is cut from the top of the full body; check it and adjust by hand if needed.
"""
import os, subprocess, sys, tempfile
from collections import deque
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None

sheet, name, exprs = sys.argv[1], sys.argv[2], sys.argv[3].split(",")
x0 = int(sys.argv[4]) if len(sys.argv) > 4 else None
HD = "--hd" in sys.argv  # sheet is already 4K: skip Real-ESRGAN
R = os.path.expanduser("~/glenalia_tools/realesrgan")
tmp = tempfile.mkdtemp()

src = Image.open(sheet).convert("RGBA")
a1 = np.array(src)
H, W = a1.shape[:2]

# label connected shapes on a half-size mask
k = 4 if HD else 2
m = (a1[..., 3] > (200 if HD else 20))[: H // k * k, : W // k * k].reshape(H // k, k, W // k, k).any(axis=(1, 3))
h, w = m.shape
lab = np.zeros((h, w), np.int32)
sizes = {}
n = 0
for y in range(h):
    for x in range(w):
        if m[y, x] and not lab[y, x]:
            n += 1
            q = deque([(y, x)]); lab[y, x] = n; c = 0
            while q:
                cy, cx = q.popleft(); c += 1
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < h and 0 <= nx < w and m[ny, nx] and not lab[ny, nx]:
                        lab[ny, nx] = n; q.append((ny, nx))
            sizes[n] = c
# the full body is the biggest shape in the left third (stacked expressions can touch and outweigh it)
left = lab[:, : w // 3]
ids, cnt = np.unique(left[left > 0], return_counts=True)
body = int(ids[np.argmax(cnt)])
def grow(l, f, shape):
    """Scale a label map up by f and pad it to the image size (edges not divisible by k)."""
    g = np.kron(l, np.ones((f, f), np.int32))[: shape[0], : shape[1]]
    return np.pad(g, ((0, shape[0] - g.shape[0]), (0, shape[1] - g.shape[1])), mode="edge")


lab1 = grow(lab, k, (H, W))
cols = np.where((lab1 == body).any(0))[0]
bx1 = int(cols.max())
if x0 is None:
    x0 = int(W * 0.5)

# Expressions are panels stacked on the right; each has a flat bottom edge, and the next head can
# rest on (and poke above) that edge. Cut each boundary at the sharpest drop in ink width, then
# hand hair that pokes above a cut back to the face below it.
xg = x0 // k
right = m & (lab != body)
right[:, :xg] = False
wv = right.sum(1).astype(int)
nE = len(exprs)
cuts_g = [0]
for i in range(1, nE):
    c = int(h * i / nE); win = int(h / nE * 0.35)
    lo, hi = max(1, c - win), min(h - 2, c + win)
    drops = wv[lo:hi] - wv[lo + 1 : hi + 1]
    cuts_g.append(lo + int(np.argmax(drops)) + 1)  # first row of the next panel
cuts_g.append(h)


def comps(mask):
    """Connected components of a small bool grid: list of (rows, cols) index arrays."""
    seen = np.zeros(mask.shape, bool); out = []
    for y, x in zip(*np.nonzero(mask)):
        if seen[y, x]:
            continue
        q = deque([(y, x)]); seen[y, x] = True; ys = []; xs = []
        while q:
            cy, cx = q.popleft(); ys.append(cy); xs.append(cx)
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = cy + dy, cx + dx
                if 0 <= ny < mask.shape[0] and 0 <= nx < mask.shape[1] and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True; q.append((ny, nx))
        out.append((np.array(ys), np.array(xs)))
    return out


pad = max(8, h // (nE * 3))
keeps = []
for i in range(nE):
    km = np.zeros_like(right)
    km[cuts_g[i] : cuts_g[i + 1]] = right[cuts_g[i] : cuts_g[i + 1]]
    keeps.append(km)
for i in range(1, nE):
    c = cuts_g[i]; top = max(0, c - pad)
    win = right[top:c]
    for ys, xs in comps(win):
        if ys.min() > 0:  # does not reach up into the panel above: it is the lower head poking up
            keeps[i - 1][ys + top, xs] = False
            keeps[i][ys + top, xs] = True
allk = np.zeros_like(right)
for km in keeps:
    allk |= km
for i, km in enumerate(keeps):  # grow one cell for soft edges, never into another face
    d = km.copy()
    d[1:] |= km[:-1]; d[:-1] |= km[1:]; d[:, 1:] |= km[:, :-1]; d[:, :-1] |= km[:, 1:]
    keeps[i] = d & ~(allk & ~km)
for km in keeps[:-1]:  # a panel ends on its widest row (the flat bottom edge): drop anything below it
    rows = np.nonzero(km.any(1))[0]
    if len(rows):
        r0, r1 = rows[0], rows[-1]; lo = r0 + int((r1 - r0) * 0.7)
        wd = km[lo : r1 + 1].sum(1); edge = lo + int(np.nonzero(wd >= wd.max() * 0.97)[0][-1])
        km[edge + 2 :] = False
for km in keeps:  # drop loose bits that start in the bottom 15% (tips of the next head's hair)
    rows = np.nonzero(km.any(1))[0]
    if len(rows):
        r0, r1 = rows[0], rows[-1]
        for ys, xs in comps(km):
            if ys.min() > r1 - (r1 - r0) * 0.15:
                km[ys, xs] = False
bands = [(cuts_g[i] * k, cuts_g[i + 1] * k) for i in range(nE)]
print("cuts (px):", [c * k for c in cuts_g])


def cut_keep(arr, km, f):
    e = arr.copy()
    keep = grow(km.astype(np.int32), f, arr.shape[:2]).astype(bool)
    e[~keep, 3] = 0
    img = Image.fromarray(e)
    return img.crop(img.getbbox())


if HD:
    big = src
else:
  # upscale colour and alpha separately (the anime model keeps edges crisp)
  bg = Image.new("RGBA", src.size, "white"); bg.alpha_composite(src)
  bg.convert("RGB").save(f"{tmp}/rgb.png"); src.getchannel("A").convert("RGB").save(f"{tmp}/a.png")
  for f in ("rgb", "a"):
      subprocess.run([f"{R}/realesrgan-ncnn-vulkan", "-i", f"{tmp}/{f}.png", "-o", f"{tmp}/{f}4.png", "-n", "realesrgan-x4plus-anime"], cwd=R, check=True, capture_output=True)
  big = Image.open(f"{tmp}/rgb4.png").convert("RGB"); big.putalpha(Image.open(f"{tmp}/a4.png").convert("L"))
a4 = np.array(big)
S4 = 1 if HD else 4
lab4 = grow(lab, k * S4, a4.shape[:2])

app = f"public/art/v2/{name}"; hd = f"art/source/{name}_hd"; dl = os.path.expanduser(f"~/Downloads/soltopia_{name}_hd")
for d in (app, hd, dl):
    os.makedirs(d, exist_ok=True)
big.save(f"{dl}/{name}_sheet_4x.png", optimize=True)

b4 = a4.copy(); b4[lab4 != body, 3] = 0
bi = Image.fromarray(b4); bi = bi.crop(bi.getbbox())
bi.save(f"{dl}/{name}_full_4x.png", optimize=True); bi.save(f"{hd}/{name}_full_4x.webp", quality=92, method=6)
b1 = a1.copy(); b1[lab1 != body, 3] = 0
bs = Image.fromarray(b1); bs = bs.crop(bs.getbbox())
full = bs.resize((round(bs.width * 720 / bs.height), 720), Image.LANCZOS)
full.save(f"{app}/full.webp", quality=92, method=6)
print(f"full {full.size} hd {bi.size}")

top = bs.crop((0, 0, bs.width, min(bs.height, bs.width)))
side = min(top.size)
top.crop(((top.width - side) // 2, 0, (top.width - side) // 2 + side, side)).resize((256, 256), Image.LANCZOS).save(f"{app}/face.webp", quality=92, method=6)

for idx, (nm, (y0, y1)) in enumerate(zip(exprs, bands)):
    e4 = cut_keep(a4, keeps[idx], k * S4); e4.save(f"{dl}/{name}_{nm}_4x.png", optimize=True); e4.save(f"{hd}/{name}_{nm}_4x.webp", quality=92, method=6)
    e1 = cut_keep(a1, keeps[idx], k)
    s = 384 / max(e1.size)
    e1 = e1.resize((round(e1.width * s), round(e1.height * s)), Image.LANCZOS)
    e1.save(f"{app}/{nm}.webp", quality=92, method=6)
    print(nm, (y0, y1), e1.size, e4.size)
