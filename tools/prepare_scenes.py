"""Land scenes + island overview for the app.
Source PNGs (from ChatGPT) in art/map/: island_overview.png, <land>.png.
Upscales x4 with Real-ESRGAN (anime model), then writes public/art/lands/<name>.webp at 1536 px wide.
Run: python3 tools/prepare_scenes.py"""
import subprocess, tempfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art" / "map"
OUT = ROOT / "public" / "art" / "lands"
ESRGAN = Path.home() / "glenalia_tools" / "realesrgan" / "realesrgan-ncnn-vulkan"
NAMES = {"island_overview": "island", "bazaar": "bazaar", "lifeguard": "lifeguard", "lighthouse": "lighthouse", "dunes": "dunes", "crater": "crater"}

OUT.mkdir(parents=True, exist_ok=True)
for src_name, out_name in NAMES.items():
    src = SRC / f"{src_name}.png"
    if not src.exists():
        continue
    dst = OUT / f"{out_name}.webp"
    if dst.exists() and dst.stat().st_mtime > src.stat().st_mtime:
        continue
    im = Image.open(src).convert("RGB")
    if ESRGAN.exists():
        with tempfile.TemporaryDirectory() as t:
            up = Path(t) / "up.png"
            subprocess.run([str(ESRGAN), "-i", str(src), "-o", str(up), "-n", "realesrgan-x4plus-anime"], check=True, capture_output=True, cwd=ESRGAN.parent)
            im = Image.open(up).convert("RGB")
    w = 1536
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(dst, "WEBP", quality=86, method=6)
    print(dst.relative_to(ROOT), im.size)
