"""Cut a character sheet (full body on the left, 5 expressions stacked on the right,
transparent background) into app files and HD 4x copies.

usage: python3 tools/cut_sheet.py <sheet.webp> <name> <expr1,expr2,...> [x0]

Writes public/art/v2/<name>/{full,face,<expr>}.webp, art/source/<name>_hd/*.webp and
~/Downloads/soltopia_<name>_hd/*.png. Needs Real-ESRGAN at ~/glenalia_tools/realesrgan.
The face icon is cut from the top of the full body; check it and adjust by hand if needed.
"""
import os, subprocess, sys, tempfile
from collections import deque
import numpy as np
from PIL import Image

sheet, name, exprs = sys.argv[1], sys.argv[2], sys.argv[3].split(",")
x0 = int(sys.argv[4]) if len(sys.argv) > 4 else None
R = os.path.expanduser("~/glenalia_tools/realesrgan")
tmp = tempfile.mkdtemp()

src = Image.open(sheet).convert("RGBA")
a1 = np.array(src)
H, W = a1.shape[:2]

# label connected shapes on a half-size mask
k = 2
m = (a1[..., 3] > 20)[: H // k * k, : W // k * k].reshape(H // k, k, W // k, k).any(axis=(1, 3))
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
body = max(sizes, key=sizes.get)  # the full body is the biggest shape
lab1 = np.kron(lab, np.ones((k, k), np.int32))[:H, :W]
cols = np.where((lab1 == body).any(0))[0]
bx1 = int(cols.max())
if x0 is None:
    x0 = int(W * 0.5)

# expression bands: rows with non-body ink right of x0, split into len(exprs) bands at the quietest rows
ink = ((a1[..., 3] > 20) & (lab1 != body))[:, x0:].sum(1).astype(float)
bands = []
cuts = [0]
for i in range(1, len(exprs)):
    centre = int(H * i / len(exprs))
    win = 90
    lo, hi = max(1, centre - win), min(H - 1, centre + win)
    cuts.append(lo + int(np.argmin(ink[lo:hi])))
cuts.append(H)
bands = list(zip(cuts[:-1], cuts[1:]))


def cut(arr, labf, y0, y1, s):
    e = arr.copy()
    keep = np.zeros(labf.shape, bool)
    keep[y0 * s : y1 * s, x0 * s :] = True
    keep &= labf != body
    e[~keep, 3] = 0
    img = Image.fromarray(e)
    return img.crop(img.getbbox())


# upscale colour and alpha separately (the anime model keeps edges crisp)
bg = Image.new("RGBA", src.size, "white"); bg.alpha_composite(src)
bg.convert("RGB").save(f"{tmp}/rgb.png"); src.getchannel("A").convert("RGB").save(f"{tmp}/a.png")
for f in ("rgb", "a"):
    subprocess.run([f"{R}/realesrgan-ncnn-vulkan", "-i", f"{tmp}/{f}.png", "-o", f"{tmp}/{f}4.png", "-n", "realesrgan-x4plus-anime"], cwd=R, check=True, capture_output=True)
big = Image.open(f"{tmp}/rgb4.png").convert("RGB"); big.putalpha(Image.open(f"{tmp}/a4.png").convert("L"))
a4 = np.array(big)
lab4 = np.kron(lab, np.ones((k * 4, k * 4), np.int32))[: a4.shape[0], : a4.shape[1]]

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

for nm, (y0, y1) in zip(exprs, bands):
    e4 = cut(a4, lab4, y0, y1, 4); e4.save(f"{dl}/{name}_{nm}_4x.png", optimize=True); e4.save(f"{hd}/{name}_{nm}_4x.webp", quality=92, method=6)
    e1 = cut(a1, lab1, y0, y1, 1)
    s = 384 / max(e1.size)
    e1 = e1.resize((round(e1.width * s), round(e1.height * s)), Image.LANCZOS)
    e1.save(f"{app}/{nm}.webp", quality=92, method=6)
    print(nm, (y0, y1), e1.size, e4.size)
