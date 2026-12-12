"""Make the ChatGPT redraw input for one hair style: back hair + standard head + brows + front hair (dark brown),
on white, crop BOX of the 1696x4096 master at 1024x1536 (the crop install_redraw.py expects).
  python3 tools/make_redraw_input.py male hair_02_buzz
"""
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import make_hair_only as mo  # noqa: E402
from install_redraw import BOX, IN  # noqa: E402

base, stem = sys.argv[1], sys.argv[2]
f = mo.HD / base / f"{stem}.png"
_, fr, bk = next(mo.layers(base, f, only="dark_brown"))
im = Image.new("RGBA", (1696, 4096), (255, 255, 255, 255))
im.alpha_composite(Image.fromarray(bk))
im.alpha_composite(Image.open(mo.HD / base / "head.png").convert("RGBA"))
im.alpha_composite(Image.open(mo.HD / base / "brows.png").convert("RGBA"))
im.alpha_composite(Image.fromarray(fr))
out = IN / f"{base}_{stem}.png" if base != "female" else IN / f"{stem}.png"
im.crop(BOX).convert("RGB").resize((1024, 1536), Image.LANCZOS).save(out)
print(out)
