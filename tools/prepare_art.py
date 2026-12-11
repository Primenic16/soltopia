"""Make light web copies of the cast art for the app (public/art/).
Source stays in art/. Run: python3 tools/prepare_art.py"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "art"
CAST = ["sollie", "pennie", "shelly", "mochi", "zuzu", "pip", "bandit", "ravi", "teo", "bruno"]
REACTIONS = ["correct", "wrong", "hint", "levelup", "shocked", "missyou"]

def save(src: Path, dst: Path, height: int):
    im = Image.open(src).convert("RGBA")
    bbox = im.getchannel("A").getbbox()
    if bbox:
        im = im.crop(bbox)
    w = round(im.width * height / im.height)
    im = im.resize((w, height), Image.LANCZOS)
    dst.parent.mkdir(parents=True, exist_ok=True)
    im.save(dst, "WEBP", quality=88, method=6)

for name in CAST:
    save(ROOT / "art/archive/old_characters/cutout" / f"{name}.png", OUT / f"{name}.webp", 480)
    for r in REACTIONS:
        p = ROOT / "art/archive/old_characters/reactions/cutout" / f"{name}_{r}.png"
        if p.exists():
            save(p, OUT / "reactions" / f"{name}_{r}.webp", 360)

# App icons: Sollie on a lavender tile
sollie = Image.open(ROOT / "art/archive/old_characters/cutout/sollie.png").convert("RGBA")
sollie = sollie.crop(sollie.getchannel("A").getbbox())
for size, pad in [(192, 0.12), (512, 0.12), (180, 0.10)]:
    tile = Image.new("RGBA", (size, size), (247, 242, 255, 255))
    inner = int(size * (1 - 2 * pad))
    s = sollie.copy()
    s.thumbnail((inner, inner), Image.LANCZOS)
    tile.alpha_composite(s, ((size - s.width) // 2, (size - s.height) // 2))
    name = "apple-icon.png" if size == 180 else f"icon-{size}.png"
    tile.convert("RGB").save(ROOT / "public" / name, optimize=True)
print("done")
