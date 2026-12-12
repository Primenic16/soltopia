"""Stray hair islands on the face (lead QC 2026-12-12): every gender x style x hair colour, components of the
front hair layer lying on the head with area under 60 game px that are not joined to the main hair."""
import cv2, numpy as np
from PIL import Image
import check_hair_holes as ch
bad = tot = 0
for g in ch.B:
    head = ch.A(ch.P / g / "creator" / "golden" / "head.webp") > 0.5
    for cdir in sorted((ch.P / g / "creator" / "hair").iterdir()):
        for f in sorted(cdir.glob("*_front.webp")):
            a = ch.A(f) > 0.3
            n, lab, st, _ = cv2.connectedComponentsWithStats(a.astype(np.uint8))
            small = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] < 60 and head[lab == i].mean() > 0.5]
            tot += 1
            if small:
                bad += 1; print(g, cdir.name, f.stem, len(small), "islands")
print(f"{bad} of {tot} layers with face islands")
