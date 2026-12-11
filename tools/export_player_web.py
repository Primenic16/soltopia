"""Export the QC-passed player, creator and islander cut-outs (art/characters_2d) to game webp files.

Run: python3 tools/export_player_web.py
Writes public/art/flat/player/... and public/art/flat/islanders/... at 1440 px tall (same as the flat cast),
and prints the asset slots (id, ratio, file) for src/content/assets.ts.
Creator layers keep their shared canvas, so a build and any hair of the same base stack exactly.
"""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art" / "characters_2d"
OUT = ROOT / "public" / "art" / "flat"
H = 1440


def export(src: Path, dst: Path):
    im = Image.open(src).convert("RGBA")
    w = round(im.width * H / im.height)
    dst.parent.mkdir(parents=True, exist_ok=True)
    im.resize((w, H), Image.LANCZOS).save(dst, "WEBP", quality=90, method=6)
    return w


def main():
    slots = []
    for base in ("female", "male"):
        w = export(SRC / "player" / f"{base}.png", OUT / "player" / base / "full.webp")
        slots.append((f"flat.player.{base}.full", f"Player ({base}, default look, flat 2D): full", w, f"/art/flat/player/{base}/full.webp"))
        for mood in ("happy", "think", "cheer"):
            w = export(SRC / "player" / "moods" / f"{base}_{mood}.png", OUT / "player" / base / f"{mood}.webp")
            slots.append((f"flat.player.{base}.{mood}", f"Player ({base}, flat 2D): {mood}", w, f"/art/flat/player/{base}/{mood}.webp"))
        layout = json.loads((SRC / "player" / "creator" / base / "layout.json").read_text())
        creator = {"builds": {}, "hair": {}}
        for kind in ("builds", "hair"):
            for name, fname in layout[kind].items():
                stem = Path(fname).stem
                cw = export(SRC / "player" / "creator" / base / fname, OUT / "player" / base / "creator" / f"{stem}.webp")
                creator[kind][name] = f"/art/flat/player/{base}/creator/{stem}.webp"
        creator["ratio"] = [cw, H]
        (OUT / "player" / base / "creator" / "layers.json").write_text(json.dumps(creator, indent=1))
    for name in ("lea", "kemi", "ben", "mia", "tomas", "cousin", "buyer"):
        w = export(SRC / "islanders" / f"{name}.png", OUT / "islanders" / name / "full.webp")
        slots.append((f"flat.islander.{name}.full", f"Islander {name} (flat 2D, approved 2026-12-11): full", w, f"/art/flat/islanders/{name}/full.webp"))
        for mood in ("worried", "relieved", "thankful"):
            w = export(SRC / "islanders" / "moods" / f"{name}_{mood}.png", OUT / "islanders" / name / f"{mood}.webp")
            slots.append((f"flat.islander.{name}.{mood}", f"Islander {name} (flat 2D): {mood}", w, f"/art/flat/islanders/{name}/{mood}.webp"))
    for sid, what, w, f in slots:
        print(f'    slot("{sid}", "{what}", {w} / {H}, "{f}"),')


if __name__ == "__main__":
    main()
