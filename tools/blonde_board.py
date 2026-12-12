"""Board: every female style, blonde hair on fair (top) and on ebony (bottom) skin, 4K head crops.
  python3 tools/blonde_board.py out.png [female]
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).parent))
import make_hair_only as mo  # noqa: E402
import render_4k as r4  # noqa: E402

out = sys.argv[1]
g = sys.argv[2] if len(sys.argv) > 2 else "female"
styles = [f.stem.split("_", 2)[2] for f in sorted((mo.HD / g).glob("hair_*_*.png"))]
W, H = 860, 1020
board = Image.new("RGBA", (W * len(styles), H * 2 + 60), (255, 255, 255, 255))
d = ImageDraw.Draw(board)
for i, s in enumerate(styles):
    d.text((i * W + 20, 20), s, fill=(0, 0, 0))
    rows = (("fair", "black"), ("ebony", "blonde")) if "mix" in sys.argv else (("fair", "blonde"), ("ebony", "blonde"))
    for j, (skin, hc) in enumerate(rows):
        im = r4.figure(g, "athletic", skin, s, hc).crop((420, 160, 1280, 1180))
        board.alpha_composite(im, (i * W, 60 + j * H))
board.convert("RGB").save(out)
board.convert("RGB").resize((board.width // 4, board.height // 4), Image.LANCZOS).save(
    out.replace(".png", "_preview.jpg"), quality=90)
print(out)
