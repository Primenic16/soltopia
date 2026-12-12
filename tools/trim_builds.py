"""Game files for the bodies under the standard head: the body's own neck trimmed beside the new neck and the
scoop skin matched to the neck colour. Writes <base>/creator/<skin>/build_<b>_trim.webp (check boards)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
import recolor_player as rp, make_heads as mh  # noqa
def job(a):
    g, b, kind = a
    hd = np.asarray(Image.open(mh.HD / g / "head.png").convert("RGBA"))
    ha = hd[..., 3] / 255
    orig = np.asarray(Image.open(mh.HD / g / f"{kind}_{b}.png").convert("RGBA"))
    body = mh.trim_body(orig, ha).copy()
    # the trim must never leave a pinhole boxed in by the head's neck and the tee: restore those pixels
    import cv2
    solid = ((body[..., 3] > 128) | (ha > 0.5)).astype(np.uint8)
    ff = solid.copy()
    cv2.floodFill(ff, np.zeros((ff.shape[0] + 2, ff.shape[1] + 2), np.uint8), (0, 0), 2)
    hole = cv2.dilate((ff == 0).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    trimmed = (orig[..., 3] != body[..., 3])
    body[hole & trimmed] = orig[hole & trimmed]
    body = mh.match_chest(body, ha, hd[..., :3].astype(float))
    if kind == "build":
        body = mh.tee_rib(body, ha)
    st = rp.analyse(body, head=False)
    for sk, col in rp.SKINS.items():
        out = mh.WEB / g / "creator" / sk / f"{kind}_{b}.webp"
        Image.fromarray(rp.recolor(body, col, None, st)).resize((596, 1440), Image.LANCZOS).save(out, quality=90, method=4)
    return f"{g} {kind} {b}"
if __name__ == "__main__":
    from multiprocessing import Pool
    jobs = [(g, b, k) for k in ("build", "base") for g, bs in (("female", ("slim", "athletic", "curvy", "plus")), ("male", ("slim", "athletic", "broad", "plus"))) for b in bs]
    if len(sys.argv) > 1:
        jobs = [j for j in jobs if j[1] in sys.argv[1:]]
    with Pool(4) as p:
        for r in p.imap_unordered(job, jobs):
            print(r, flush=True)
