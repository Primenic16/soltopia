"""Fresh cut of the locked logo (logo 67) from its white-background 4K master (QC 2026-12-11).

1. Background = everything connected to the border that is white, or the light low-saturation drop shadow
   the art baked onto the white (chroma < 0.1, lightness > 0.75).
2. Edge band (3 px next to the background): alpha solved against white using the nearest solid colour,
   c = a*F + (1-a)*255, so no white rim and no grey smudges survive.
3. Frame: same crop as the previous cut (offset 80, 92; 3698 x 2314), so logo.webp and the splash layers line up.
4. Exports: the 4K transparent master, public/brand/logo.webp (1200 x 751) and splash/waves.webp (1600 x 1001,
   the same cut with the coins and sun removed using the previous waves layer as the "which parts" mask).
Old files are archived by the caller (art/archive/brand_halo_2026-12-11/).
"""
import numpy as np
from PIL import Image, ImageFilter
from collections import deque

MASTER = "art/source/logo/final_4k/logo_67_4k.png"
OUT_4K = "art/source/logo/final_4k/logo_67_4k_transparent.png"
OLD_WAVES = "art/archive/brand_halo_2026-12-11/splash/waves.webp"
X0, Y0, W, H = 80, 92, 3698, 2314

m = np.asarray(Image.open(MASTER).convert("RGB")).astype(np.float64)
r, g, b = m[..., 0] / 255, m[..., 1] / 255, m[..., 2] / 255
mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
l = (mx + mn) / 2
s = np.where(mx - mn < 1e-6, 0, (mx - mn) / (1 - np.abs(2 * l - 1) + 1e-9))
# Chroma, not HSL saturation: near white a tiny tint already reads as s 0.3, but the art itself is strongly coloured.
bgish = (mn > 0.93) | (((mx - mn) < 0.1) & (l > 0.75))

# Flood fill from the border through background-ish pixels.
hh, ww = bgish.shape
bg = np.zeros_like(bgish)
q = deque()
for x in range(ww):
    for y in (0, hh - 1):
        if bgish[y, x] and not bg[y, x]: bg[y, x] = True; q.append((y, x))
for y in range(hh):
    for x in (0, ww - 1):
        if bgish[y, x] and not bg[y, x]: bg[y, x] = True; q.append((y, x))
while q:
    y, x = q.popleft()
    for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
        if 0 <= ny < hh and 0 <= nx < ww and bgish[ny, nx] and not bg[ny, nx]:
            bg[ny, nx] = True; q.append((ny, nx))

# Light streaks cut off from the background by a 1-2 px darker line (along the wave base): background-ish
# pixels within 4 px of the background join it, then the fill continues from them. Repeat until stable.
for _ in range(4):
    near = np.asarray(Image.fromarray((bg * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
    seeds = bgish & near & ~bg
    if not seeds.any():
        break
    ys, xs = np.nonzero(seeds)
    bg[ys, xs] = True
    q = deque(zip(ys.tolist(), xs.tolist()))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < hh and 0 <= nx < ww and bgish[ny, nx] and not bg[ny, nx]:
                bg[ny, nx] = True; q.append((ny, nx))
    # The thin darker line left between them is now an island of foreground inside background: drop slivers.
fgimg0 = Image.fromarray(((~bg) * 255).astype(np.uint8))
opened = np.asarray(fgimg0.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))) > 0
bg = bg | ~opened

fg = ~bg
# Solid colours: foreground pixels at least 3 px from the background.
fgimg = Image.fromarray((fg * 255).astype(np.uint8))
solid = np.asarray(fgimg.filter(ImageFilter.MinFilter(7))) > 0
band = fg & ~solid
# Spread solid colours outward into the band (weighted box blur, a few passes).
def box(a, r=2):
    """Mean over a (2r+1)^2 window, edges padded."""
    p = np.pad(a, ((r + 1, r), (r + 1, r)) + ((0, 0),) * (a.ndim - 2), mode="edge")
    c = p.cumsum(0).cumsum(1)
    k = 2 * r + 1
    return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / (k * k)


fill = np.where(solid[..., None], m, 0.0)
known = solid.astype(np.float64)
for _ in range(5):
    sb = box(fill * known[..., None])
    wb = box(known)
    new = (known < 0.5) & (wb > 0.02)
    fill[new] = sb[new] / wb[new][:, None]
    known = np.where(new, 1.0, known)
alpha = fg.astype(np.float64)
F = fill[band]
C = m[band]
dF = 255 - F
dC = 255 - C
a = np.clip((dC * dF).sum(1) / np.maximum((dF * dF).sum(1), 1e-6), 0, 1)
alpha[band] = a
rgb = m.copy()
rgb[band] = F  # the solid colour; alpha carries the edge
rgb[bg] = 0

out = np.dstack([rgb, alpha * 255]).round().astype(np.uint8)[Y0:Y0 + H, X0:X0 + W]
cut = Image.fromarray(out)
cut.save(OUT_4K)
cut.resize((1200, 751), Image.LANCZOS).save("public/brand/logo.webp", "WEBP", quality=92, method=6)

old_w = Image.open(OLD_WAVES).convert("RGBA").resize((W, H), Image.LANCZOS)
wa = np.asarray(old_w)[..., 3].astype(np.float64)
# The old layer's exterior edge had the halo; only use it to drop the coins and sun (interior), so shrink nothing outside.
keep = np.minimum(out[..., 3].astype(np.float64), np.where(wa > 127, 255, wa * 2))
waves = Image.fromarray(np.dstack([out[..., :3], keep]).round().astype(np.uint8))
waves.resize((1600, 1001), Image.LANCZOS).save("public/brand/splash/waves.webp", "WEBP", quality=92, method=6)
print("done")
