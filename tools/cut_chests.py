"""Cut the Topia chest sheet (3 sizes x closed/open on light lilac) into transparent chests.

Run: python3 tools/cut_chests.py [stem]   (default stem: topia_chests_v1)
Reuses the character cutter (tools/cut_player.py): same lilac key, 4x Real-ESRGAN, soft HD edges.
Writes art/props_2d/shop/chest_<size>_<state>.png (2x the sheet size, so the three sizes keep their
relative scale), HD masters in art/props_2d/shop/hd/ (not committed), and the web copies
public/art/flat/shop/chest_<size>_<state>.webp at 720 px for the largest chest.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cut_player as cp  # noqa: E402

SHOP = Path(__file__).resolve().parent.parent / "art" / "props_2d" / "shop"
WEB = Path(__file__).resolve().parent.parent / "public" / "art" / "flat" / "shop"
SIZES = ["small", "medium", "large"]
STATES = ["closed", "open"]


def main(stem="topia_chests_v1"):
    cp.ROOT = SHOP
    small, mask, hd = cp.cut_sheet(stem, keep_warm=True, pocket_tol=8, wedges=False, tight=False)
    H, W = mask.shape
    lab, comps = cp.components(mask > 127)
    # each shape goes to the grid cell (3 columns x 2 rows) holding its centre: sparkles stay with their chest
    cell = lambda p: (int(p[:, 0].mean() * 2 // H), int(p[:, 1].mean() * 3 // W))
    big = max(len(p) for p in comps)
    web_scale = None
    for r, state in enumerate(STATES):
        for c, size in enumerate(SIZES):
            ids = [i for i, p in enumerate(comps, 1) if cell(p) == (r, c) and len(p) > 30]
            own = np.isin(lab, ids)
            ys, xs = np.nonzero(own)
            t, b, l, rr = ys.min() - 3, ys.max() + 4, xs.min() - 3, xs.max() + 4
            piece = hd[t * cp.S:b * cp.S, l * cp.S:rr * cp.S].copy()
            # this chest's shapes, grown 3 px so the hard 4x blocks never trim the soft edge (QC 861edc9 steps);
            # the chests sit far apart on the sheet, so growing never reaches a neighbour
            grown = np.asarray(Image.fromarray((own * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))) > 0
            m = np.kron(grown[t:b, l:rr], np.ones((cp.S, cp.S), bool))
            piece[..., 3] *= m
            name = f"chest_{size}_{state}.png"
            cp.save(piece, name, height=(b - t) * 2)
            if web_scale is None:
                web_scale = 720 / ((H // 2) * 0.9)  # largest chest about 720 px tall on the web
            img = Image.open(SHOP / name)
            wh = round((b - t) * web_scale)
            WEB.mkdir(parents=True, exist_ok=True)
            img.resize((round(img.width * wh / img.height), wh), Image.LANCZOS).save(WEB / name.replace(".png", ".webp"), "WEBP", quality=90, method=6)
            print(name, img.size, "web", wh, "parts", len(ids))


if __name__ == "__main__":
    main(*sys.argv[1:])
