"""4K composite of one figure for QC boards, from the same layer code as the game export (make_hair_only.layers):
back hair, body (trim, scoop match, tee rib), head, brows, front hair. Pocket fills done at game size are not
in this view."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
import recolor_player as rp, make_heads as mh, make_hair_only as mo  # noqa
def figure(g, build, skin, style, hc="dark_brown"):
    H = mh.HD
    f = next((H / g).glob(f"hair_*_{style}.png"))
    _, fr, bk = next(mo.layers(g, f, only=hc))
    hd = np.asarray(Image.open(H / g / "head.png").convert("RGBA")); ha = hd[..., 3] / 255
    c = rp.SKINS[skin]
    im = Image.new("RGBA", (1696, 4096), (236, 232, 245, 255))
    im.alpha_composite(Image.fromarray(bk))
    orig = np.asarray(Image.open(H / g / f"build_{build}.png").convert("RGBA"))
    b = mh.tee_rib(mh.match_chest(mh.trim_body(orig, ha), ha, hd[..., :3].astype(float)), ha)
    im.alpha_composite(Image.fromarray(rp.recolor(b, c, None, rp.analyse(b, head=False))))
    im.alpha_composite(Image.fromarray(rp.recolor(hd, c, None, rp.analyse(hd, head=False))))
    im.alpha_composite(Image.open(H / g / "brows.png").convert("RGBA"))
    im.alpha_composite(Image.fromarray(fr))
    return im
