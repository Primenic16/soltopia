"""Hair-only layers from the old whole-head hair layers (owner spec 2026-12-12).

The face, ears and neck are cut away; only hair stays (fringe, sides, nape, buns, long hair).
Fades (stubble over skin) keep their hair colour with alpha falling off towards the skin side.
Edge pixels take the colour of the nearest solid hair pixel, so no skin halo shows on any skin tone.
Hair layers are skin-independent: public/art/flat/player/<base>/creator/hair/<hairColour>/hair_NN_<style>.webp
  python3 tools/make_hair_only.py [female|male] [style-substring]
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import recolor_player as rp  # noqa: E402

REPO = Path(__file__).resolve().parent.parent
HD = REPO / "art/characters_2d/player/hd/creator"
WEB = REPO / "public/art/flat/player"


BROW_HAIR = np.zeros((1, 1), bool)


def hair_alpha(rgba, st, head_a):
    global BROW_HAIR
    BROW_HAIR = np.zeros(rgba.shape[:2], bool)
    w_hair = st["w"][1]
    a = w_hair.copy()
    if REDRAWN[0]:
        # off the head, every drawn pixel that is not skin is hair (the colour classes missed a light crown band)
        a = np.maximum(a, ((rgba[..., 3] > 128) & (head_a < 0.5) & (st["w"][0] < 0.5)).astype(float))
        a = np.clip((cv2.GaussianBlur(a.astype(np.float32), (0, 0), 3) - 0.5) * 1.5 + 0.5, 0, 1)
    if "fade" in st:
        m, proj, _ = st["fade"]
        a = np.maximum(a, m * (1 - proj))
    a = a * (rgba[..., 3] / 255.0)
    # the old face's outline (skin-weighted rim pixels) is not hair: it showed as an orange arc
    ws_ = st["w"][0]
    if REDRAWN[0]:
        ws_ = cv2.GaussianBlur(ws_.astype(np.float32), (0, 0), 4)  # the coarse weight map left stepped edges
    a = a * np.clip(1 - ws_ * 1.5, 0, 1)
    if REDRAWN[0]:
        # a redrawn source is drawn for this head: only its own brows and loose specks are not hair
        if True:
            # drawn brows are never hair (the head has its own brows); ChatGPT moves them a little, so only
            # hairline-thin slivers (< 15 px at 4K) left round a brow go too: a strand is never cut
            # (the brow finder takes the topmost dark shapes, which on a redraw can be dark strands at the crown:
            # only shapes over the head's real brows count)
            lb_ = np.asarray(Image.open(HD / BASE[0] / "brows.png"))[..., 3] > 25
            near = cv2.dilate(lb_.astype(np.uint8), np.ones((151, 151), np.uint8)) > 0
            # the brow finder often finds nothing on a redraw: the drawn brows are the near-black shapes there
            # (the brown hair's darkest shade is well above this)
            db = (rgba[..., :3].max(-1) < 60) & (rgba[..., 3] > 128)
            if st.get("brows") is not None:
                db |= st["brows"][0] > 0.05
            n_, lab_ = cv2.connectedComponents(db.astype(np.uint8))
            ok = np.unique(lab_[near & db])
            db = np.isin(lab_, ok[ok > 0]) & near
            cut = cv2.dilate(db.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
            # a drawn brow (or brow tail) mostly surrounded by hair lies under the hair: it is hair, not a cut (the
            # cut left a hook-shaped hair piece on long waves, lead QC v7)
            nb, lb_lab = cv2.connectedComponents(cut.astype(np.uint8))
            for k in range(1, nb):
                c = lb_lab == k
                ring = (cv2.dilate(c.astype(np.uint8), np.ones((15, 15), np.uint8)) > 0) & ~c
                if ring.any() and (a[ring] > 0.5).mean() > 0.5:
                    cut = cut & ~c
                    a = np.where(c, 1.0, a)
                    # only a brow tail at the hair's edge (touching visible skin) takes the hair colour round it;
                    # dark braid shadows inside the hair keep their own shade (QC v8: light squares in braids)
                    sv = (head_a > 0.5) & (a < 0.5)
                    if (cv2.dilate(c.astype(np.uint8), np.ones((15, 15), np.uint8)) > 0)[sv].any():
                        BROW_HAIR[:] = BROW_HAIR | (cv2.dilate(c.astype(np.uint8), cv2.getStructuringElement(
                            cv2.MORPH_ELLIPSE, (7, 7))) > 0)
            a = np.where(cut, 0.0, a)
            # ChatGPT also draws the brow tail under the hair in dark BROWN (79,39,28), missed by the near-black
            # test: dark pixels by the brows at the hair's skin edge are hair coloured from around them (owner:
            # "residue on the eyebrows"); nothing is cut
            skin_vis = cv2.dilate(((head_a > 0.5) & (a < 0.5)).astype(np.uint8), np.ones((25, 25), np.uint8)) > 0
            near_b = cv2.dilate(lb_.astype(np.uint8), np.ones((41, 41), np.uint8)) > 0  # not the braid shadows above
            dark2 = (rgba[..., :3].max(-1) < 100) & (rgba[..., 3] > 128) & near_b & skin_vis & (a > 0.5)
            BROW_HAIR[:] = BROW_HAIR | (cv2.dilate(dark2.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0)
            zone = cv2.dilate((db | lb_).astype(np.uint8), np.ones((31, 31), np.uint8)) > 0
            thick = cv2.morphologyEx((a > 0.5).astype(np.uint8), cv2.MORPH_OPEN,
                                     cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))) > 0
            thick = cv2.dilate(thick.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
            a = np.where(zone & ~thick, 0.0, a)
        # small light pockets inside the hair (highlights read as skin) are hair
        holes = ((a < 0.5) & (rgba[..., 3] > 128)).astype(np.uint8)
        n, lab, stt, _ = cv2.connectedComponentsWithStats(holes)
        small = np.zeros(n, bool)
        small[1:] = stt[1:, cv2.CC_STAT_AREA] < 4000
        a = np.where(small[lab] & (holes > 0) & ~(head_a > 0.5), 1.0, a)
        # the redraw's face is not pixel-exact (ChatGPT moves brows a little): on the head, every non-hair
        # pocket that is not the open face itself is hair (a cut drawn brow left a brow-shaped skin hole)
        on = head_a > 0.5
        open_ = ((a < 0.5) & on).astype(np.uint8)
        n, lab, stt, _ = cv2.connectedComponentsWithStats(open_)
        if n > 2:
            main = 1 + np.argmax(stt[1:, cv2.CC_STAT_AREA])
            # drawn skin stays skin (an ear cut off from the face by loose strands became a hair blob)
            pockets = (lab > 0) & (lab != main) & (st["w"][0] < 0.5)
            a = np.where(pockets, 1.0, a)
        # owner 2026-12-13 (repeated, firmly): hair may hide the brows. The drawn hair is kept exactly as drawn;
        # nothing is ever cut back to show a brow
        # last: sub-9 px edge slivers lying on the head's own brow (the redraw's brow outline, lightened by the
        # recolour into a grey strip) go; real strands are thicker and stay
        lb2 = np.asarray(Image.open(HD / BASE[0] / "brows.png"))[..., 3] > 25
        th9 = cv2.morphologyEx((a > 0.5).astype(np.uint8), cv2.MORPH_OPEN,
                               cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) > 0
        th9 = cv2.dilate(th9.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        a = np.where((cv2.dilate(lb2.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0) & ~th9, 0.0, a)
        solid = (a > 0.1).astype(np.uint8)
        n, lab, stt, _ = cv2.connectedComponentsWithStats(solid)
        keep = np.zeros(n, bool)
        keep[1:] = stt[1:, cv2.CC_STAT_AREA] > 6000
        return a * (keep[lab] | (solid == 0))
    # the old drawn brows (sometimes joined to the fringe) are not hair: the head has its own brows now
    if st.get("brows") is not None:
        ba = st["brows"][0]
        # owner 2026-12-12: hair may hide the brows and even the eyes, so the hair mass itself is never cut;
        # only loose old-brow pixels outside the hair core go
        cut = (ba > 0.05) & (w_hair < 0.95)
        # the old brow joined to the fringe counted as hair and came out as a gold brow-shaped arc (lead QC):
        # inside the old brow shape, pixels darker than the hair's darkest tones are the drawn brow
        # it is drawn in the hair's own tone, so the old brow outline itself is cut (not dilated: the fringe
        # around it stays)
        # ... but only for an old brow that shows on the face; a brow the hair surrounds (long waves) was hidden
        # under the hair, and cutting it punched a brow-shaped hole with a thin hair rim (lead QC)
        nb, lb = cv2.connectedComponents((ba > 0.5).astype(np.uint8))
        for k in range(1, nb):
            bk = lb == k
            ring = (cv2.dilate(bk.astype(np.uint8), np.ones((31, 31), np.uint8)) > 0) & ~bk
            if (a[ring] > 0.5).mean() < 0.8:
                # with its soft outline, which otherwise stays as a thin hair rim round the new brow
                cut = cut | ((cv2.dilate(bk.astype(np.uint8), np.ones((17, 17), np.uint8)) > 0) & (ba > 0.01))
        a = a * (1 - cut)
    # forehead pixels the old recolour repaints as skin (old brow tips joined to the hair): not hair
    if st.get("skin_fill") is not None and st["skin_fill"].any():
        sf = cv2.dilate(st["skin_fill"].astype(np.uint8), np.ones((3, 3), np.uint8))
        a = a * (1 - sf * (w_hair < 0.95))
    # thin leftovers lying over the face (old brow or lash lines joined to the fringe) are not hair
    face = cv2.erode((head_a > 0.5).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    body_ = (a > 0.5).astype(np.uint8)
    opened = cv2.morphologyEx(body_, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19))) > 0
    thin = (body_ > 0) & ~cv2.dilate(opened.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & face
    a = a * ~thin
    # brow zone (lead QC 2026-12-12: gold blobs and ticks on the brows of the braids and pixie): pieces of hair
    # narrower than ~75 px (4K) over the new brows are old brow leftovers, not fringe
    bz = (np.asarray(Image.open(HD / BASE[0] / "brows.png"))[..., 3] > 25).astype(np.uint8)
    bz = (cv2.dilate(bz, np.ones((41, 41), np.uint8)) > 0) & face
    body_ = (a > 0.3).astype(np.uint8)
    opened = cv2.morphologyEx(body_, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (75, 75))) > 0
    a = a * ~(bz & (body_ > 0) & ~cv2.dilate(opened.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool))
    # fades / undercuts (lead QC: flat hard-edged blocks): a soft, see-through stubble tint that follows the
    # new head's curve
    if "fade" in st:
        m, proj, _ = st["fade"]
        fz = cv2.dilate((m > 0.05).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
        fz &= head_a > 0.02  # the shaved side lies on the head
        # owner 2026-12-13: still a hard light band. Stubble now fades out with distance from the hair mass
        # (strong at the hairline, gone toward the face and ear) and the zone's own edge is feathered
        mass = ((a > 0.9) & ~fz).astype(np.uint8)
        d = cv2.distanceTransform(1 - mass, cv2.DIST_L2, 5)
        fall = np.exp(-d / 90.0)
        soft = cv2.GaussianBlur(fz.astype(np.float32), (0, 0), 25)
        stub = cv2.GaussianBlur((0.25 * fall * head_a).astype(np.float32), (0, 0), 8)
        a = a * (1 - soft) + np.minimum(stub, a) * soft
    # drop specks and islands (lash lines, old earrings, brow ticks): anything small not joined to the hair
    solid = (a > 0.1).astype(np.uint8)
    n, lab, stt, _ = cv2.connectedComponentsWithStats(solid)
    keep = np.zeros(n, bool)
    keep[1:] = stt[1:, cv2.CC_STAT_AREA] > 6000
    near = cv2.dilate((keep[lab] & (solid > 0)).astype(np.uint8), np.ones((5, 5), np.uint8))
    return a * near


BASE, W_SKIN, CONT, UNDER = [None], [None], [None], [None]
REDRAWN = [False]
FADE_SIDE = [False]
# eye band per head (4K): y0, y1, x0, x1 round both eyes
EYES = {"female": (520, 720, 700, 1150), "male": (450, 600, 760, 1080)}


def straight_runs(a, g, minrun=40):
    """Rows where the front hair's inner edge, walking out from the face centre in the eye band, stays within
    +-1 px for more than minrun rows: (side, first row, length, x)."""
    y0, y1, x0, x1 = EYES[g]
    cx = (x0 + x1) // 2
    out = []
    for side in (-1, 1):
        xs = []
        for y in range(y0, y1):
            row = a[y, x0:x1 + 1] > 0.5
            if side < 0:
                hit = np.nonzero(row[:cx - x0 + 1][::-1])[0]
                xs.append(cx - hit[0] if len(hit) else None)
            else:
                hit = np.nonzero(row[cx - x0:])[0]
                xs.append(cx + hit[0] if len(hit) else None)
        start = 0
        for i in range(1, len(xs) + 1):
            if i == len(xs) or xs[i] is None or xs[start] is None or abs(xs[i] - xs[start]) > 1:
                if xs[start] is not None and i - start > minrun:
                    out.append((side, y0 + start, i - start, xs[start]))
                start = i
    return out


_EYE_X = {}


def eye_x(g):
    """x extent of the head's dark eye shapes in the eye band (4K)."""
    if g not in _EYE_X:
        hd = np.asarray(Image.open(HD / g / "head.png").convert("RGBA"))
        y0, y1 = EYES[g][:2]
        dark = (hd[y0:y1, :, :3].astype(int).sum(-1) < 150) & (hd[y0:y1, :, 3] > 200)
        xs = np.nonzero(dark.any(0))[0]
        _EYE_X[g] = (xs.min(), xs.max())
    return _EYE_X[g]


def curve_runs(a, g, head_a):
    """Lead QC 2026-12-12: a straight vertical hair edge across an eye (within 10 px of its liner) reads as a
    mask line. Bow such a run gently away from the face (up to 1/3 of its length, 40 px at most), cutting hair
    on the head only, so the edge follows a strand curve and the eye corner shows."""
    a = a.copy()
    lo, hi = eye_x(g)
    for side, y, n, x in straight_runs(a, g):
        if not (lo - 10 <= x <= hi + 10):
            continue
        pad = n // 2
        ys = np.arange(y - pad, y + n + pad)
        t = (ys - ys[0]) / (len(ys) - 1)
        bulge = min(40, n / 3) * np.sin(np.pi * t) ** 1.5
        for yy, b in zip(ys, bulge):
            if b < 1:
                continue
            xs = slice(x - 2, int(x + b)) if side > 0 else slice(int(x - b) + 1, x + 3)
            a[yy, xs] = np.where(head_a[yy, xs] > 0.5, 0, a[yy, xs])
    return a


# the standard heads' ears (4K boxes x, y, w, h), measured on head.png
EARS = {"female": [(1100, 636, 100, 180), (612, 650, 125, 177)], "male": [(620, 525, 110, 155), (1050, 525, 55, 140)]}  # per job (each worker process runs one job at a time)


def chin_row(head_a):
    """First row below the widest row (ears) where the head narrows to about the neck's width."""
    hd = head_a > 0.5
    ys = np.nonzero(hd.any(1))[0]
    w = hd.sum(1)
    neck_w = w[ys.max() - 60]
    widest = ys.min() + int(np.argmax(w[ys.min():ys.max()]))
    for y in range(widest, ys.max()):
        if w[y] < neck_w * 1.35:
            return y
    return ys.max()


def back_alpha(rgba, front, head_a):
    """Hair underlayer behind the head (owner 2026-12-12: background showed between the hair and the ears).
    The outline of hair + head is closed with a large round brush, down to the chin: the notches round the
    ears and temples fill with smooth rounded shapes (row-by-row fills gave bars and blocks at 4K). Below the
    chin nothing is added, so no dark blocks appear beside the neck."""
    hm = front > 0.5
    hd = head_a > 0.5
    # a redrawn style is drawn to fit the head: only pinholes need sealing (the big fill stopped in a hard
    # horizontal edge at the chin row)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41) if REDRAWN[0] else (161, 161))
    closed = cv2.morphologyEx((hm | hd).astype(np.uint8), cv2.MORPH_CLOSE, k) > 0
    chin = chin_row(head_a)
    fill = closed & (head_a < 0.98)
    # below the chin row keep only the parts of the fill that hair covers on both sides (inside the hairdo);
    # a hard row limit drew a straight edge and a fade a see-through band (4K check)
    low = fill.copy()
    low[:chin] = False
    hair_l = np.maximum.accumulate(hm, axis=1)
    hair_r = np.maximum.accumulate(hm[:, ::-1], axis=1)[:, ::-1]
    d_hair = cv2.distanceTransform((~hm).astype(np.uint8), cv2.DIST_L2, 5)
    d_head = cv2.distanceTransform((~hd).astype(np.uint8), cv2.DIST_L2, 5)
    low &= hair_l & hair_r & (d_hair + d_head < 90)  # thin gaps between a strand and the jaw/neck only
    if not REDRAWN[0]:
        fill[chin:] = False
        fill |= low
    # hair the old face hid (lead QC: straight cuts at the old jaw/neck line on long styles): where the old
    # drawing had face/neck skin beside the hair and the new head no longer covers it, the hair continues
    # behind, in its own colour, so its edge is not a straight mask cut
    old_skin = (rgba[..., 3] > 128) & (W_SKIN[0] > 0.5) & ~hd
    near_hair = cv2.distanceTransform((~hm).astype(np.uint8), cv2.DIST_L2, 5) < 200
    cont = old_skin & near_hair
    cont[:chin_row(head_a) - 150] = False  # only round the jaw and neck, where the old face sat over hair
    n, lab, stt, _ = cv2.connectedComponentsWithStats(cont.astype(np.uint8))
    touch = np.unique(lab[(cv2.dilate(hm.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0) & cont])
    cont = np.isin(lab, touch[touch > 0])
    CONT[0] = cont
    back = np.maximum(np.maximum(front, fill.astype(float)), cont.astype(float))
    return cv2.GaussianBlur(back.astype(np.float32), (0, 0), 1.0).clip(0, 1)


def bleed(rgb, solid):
    d, idx = cv2.distanceTransformWithLabels((1 - solid).astype(np.uint8), cv2.DIST_L2, 5,
                                             labelType=cv2.DIST_LABEL_PIXEL)
    zy, zx = np.nonzero(solid)
    lut = np.zeros((idx.max() + 1, 2), np.int64)
    lut[idx[zy, zx]] = np.stack([zy, zx], 1)
    yy, xx = lut[idx].transpose(2, 0, 1)
    return rgb[yy, xx]


def layers(base, f, only=None):
    """Yield (hairColour, front RGBA, back RGBA) at 4K for one style."""
    rgba = np.asarray(Image.open(f).convert("RGBA"))
    st = rp.analyse(rgba, head=True, base=base)
    BASE[0], W_SKIN[0] = base, st["w"][0]
    head_a = np.asarray(Image.open(HD / base / "head.png"))[..., 3] / 255.0
    REDRAWN[0] = (HD / base / "archive_pre_redraw" / f.name).exists()
    FADE_SIDE[0] = "fade" in f.name and BASE[0] == "female"
    if REDRAWN[0] and "fade" not in f.name:
        st.pop("fade", None)  # the fade finder misread a redrawn crown as a shaved fade and cut holes in it
    a = hair_alpha(rgba, st, head_a)
    back = back_alpha(rgba, a, head_a)
    # hair behind the neck (lead QC: straight cuts on long styles, the old neck's occlusion line): below the
    # chin, hair within the neck's width goes to the back layer only, so the new neck hides its edge; and the
    # back hair continues a little under the head so no cut line shows beside the neck
    chin = chin_row(head_a)
    neck = cv2.dilate((head_a > 0.5).astype(np.uint8), np.ones((1, 61), np.uint8)) > 0
    behind = neck.copy()
    behind[:chin] = False
    if REDRAWN[0]:
        behind[:] = False  # a redraw puts hair in front of the neck on purpose
    d_hair = cv2.distanceTransform((~(a > 0.5)).astype(np.uint8), cv2.DIST_L2, 5)
    under = (head_a > 0.3) & (d_hair < 300)
    under[:chin - 200] = False
    UNDER[0] = under
    back = np.maximum(back, under.astype(float))
    a = a * ~behind
    # a redrawn source (owner 2026-12-13: "just redo it") is drawn for this head: none of the patching below
    redrawn = (HD / base / "archive_pre_redraw" / f.name).exists()
    el = lambda k: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    if not redrawn:
        # ears (lead QC: a V bite and a grey smudge on the side braid's lobe): pale grey pixels are old earrings,
        # never hair; hair that covers only part of an ear went behind the old ear, so it goes behind the new one
        hh_, ss_, vv_ = rp.hsv(rgba[..., :3].astype(float))
        a = a * ~((ss_ < 0.18) & (vv_ > 0.5) & (st["w"][1] < 0.95))
        for x, y, w, h in EARS[base]:
            ear = np.zeros(a.shape, bool)
            ear[y:y + h, x:x + w] = True
            ear &= head_a > 0.5
            if ear.any() and (a[ear] > 0.5).mean() < 0.5:
                a = a * ~ear
        # brows half under the fringe read as broken flecks (lead QC 2026-12-12). Per brow: mostly covered ->
        # the hair covers all of it, smoothly; only grazed -> the small bits of hair on it go (the fringe itself
        # is not cut back: owner rule, hair may cover the brows)
        # owner 2026-12-13 ("hair that falls on the faces"): the inner contour on the face kept the old head's
        # forehead and brow shapes as skin hooks, notches and spikes. On the face, the front hair is redrawn as a
        # smooth shape: closing fills hooks and notches, opening drops spikes, a blur rounds the steps
        face = (head_a > 0.5)
        face[chin_row(head_a):] = False
        m = (a > 0.5).astype(np.uint8)
        el = lambda k: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
        sm = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_CLOSE, el(91)), cv2.MORPH_OPEN, el(61))
        sm = np.clip((cv2.GaussianBlur(sm.astype(np.float32), (0, 0), 9) - 0.5) * 3 + 0.5, 0, 1)
        fz = cv2.erode(face.astype(np.uint8), el(9)) > 0
        a = np.where(fz, sm.astype(float), a)
        # the ring along the head's edge kept the old curl outlines as thin lines: thin strands there go
        ring = (cv2.dilate(face.astype(np.uint8), el(41)) > 0) & ~fz
        ring[chin_row(head_a):] = False
        thick = cv2.morphologyEx((a > 0.5).astype(np.uint8), cv2.MORPH_OPEN, el(11))
        thick = cv2.dilate(thick, el(3)) > 0
        a = np.where(ring & ~thick, 0, a)
        # the ear rule again, after the smoothing (its closing refilled a hair-behind ear with streaky hair);
        # the ear's soft rim goes too, or it stays in the hair as a thin ear outline
        for x, y, w, h in EARS[base]:
            ear = np.zeros(a.shape, bool)
            ear[y:y + h, x:x + w] = True
            core = ear & (head_a > 0.5)
            if core.any() and (a[core] > 0.5).mean() < 0.5:
                box = np.zeros(a.shape, bool)
                box[y - 10:y + h + 10, x - 10:x + w + 10] = True
                a = a * ~(box & (cv2.dilate((head_a > 0.02).astype(np.uint8), el(7)) > 0))
        ba = np.asarray(Image.open(HD / base / "brows.png"))[..., 3] / 255.0
        n, lab = cv2.connectedComponents((ba > 0.1).astype(np.uint8))
        hair = a > 0.5
        for i in range(1, n):
            br = lab == i
            if br.sum() < 500:
                continue
            cov = hair[br].mean()
            hair = a > 0.5
            zone = cv2.dilate(br.astype(np.uint8), np.ones((15, 15), np.uint8)) > 0
            if cov > 0.35:
                patch = cv2.morphologyEx((zone | hair).astype(np.uint8), cv2.MORPH_CLOSE,
                                         cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41))) > 0
                add = patch & (cv2.dilate(zone.astype(np.uint8), np.ones((25, 25), np.uint8)) > 0)
                a = np.maximum(a, add.astype(float))
            elif cov > 0:
                # grazed: hair may cover a brow but never notch it (owner 2026-12-13): the hair edge moves back off
                # the brow along a smooth curve (the brow's padded convex hull), never along the brow's own shape
                pts = cv2.findNonZero((cv2.dilate(br.astype(np.uint8), el(31)) > 0).astype(np.uint8))
                hull = np.zeros(br.shape, np.uint8)
                cv2.fillConvexPoly(hull, cv2.convexHull(pts), 1)
                a = a * (1 - hull)
                mm = cv2.morphologyEx((a > 0.5).astype(np.uint8), cv2.MORPH_OPEN, el(41))
                mm = np.clip((cv2.GaussianBlur(mm.astype(np.float32), (0, 0), 6) - 0.5) * 3 + 0.5, 0, 1)
                a = np.where(fz, np.minimum(mm, a), a)
    # colour only from real hair pixels, so no skin colour can reach the hair layers
    solid = (st["w"][1] > 0.9) & (a > 0.5)
    # old brow and forehead-fill pixels inside the hair stay (hair may cover brows) but take the hair colour
    oldbits = np.zeros(solid.shape, bool)
    if st.get("brows") is not None:
        oldbits |= st["brows"][0] > 0.05
    if st.get("skin_fill") is not None:
        oldbits |= st["skin_fill"].astype(bool)
    oldbits = cv2.dilate(oldbits.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
    # also anything in the hair that is still skin-coloured (hue of the golden skin, bright)
    hh, ss, vv = rp.hsv(rgba[..., :3].astype(float))
    if not redrawn:  # redraws: braid highlights sit on this threshold and came out as cream blotches (QC v8)
        oldbits |= (hh > 12) & (hh < 40) & (ss > 0.45) & (vv > 0.55)
    solid = (solid & ~oldbits).astype(np.uint8)
    oldbits_r = oldbits & (a > 0.5)
    if not solid.any():
        solid = (a > 0.85).astype(np.uint8)
    # the old shaved side reached past the narrower new head and showed as a grey/light band (owner
    # 2026-12-13): off the new head, fade pixels that are not real hair go, so the shaved side is the head
    if "fade" in st:
        fm = st["fade"][0] > 0.05
        # the shaved side is drawn lighter than the hair itself (stubble over skin): pick it by tone
        lum = rgba[..., :3].astype(float) @ np.array([0.3, 0.59, 0.11])
        light = lum > st["hair_lum"][1] * 1.1
        # on the head too: the smoothing made that lighter tone solid, and recoloured it read as a light band
        off = fm & (light | ((head_a < 0.5) & (st["w"][1] < 0.95)))
        off = cv2.morphologyEx(off.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)) > 0
        a = a * ~off
        back = back * ~off
    if redrawn:
        # last: small gaps inside the drawn hair (light highlights, edge specks) are hair
        holes = ((a < 0.5) & (rgba[..., 3] > 128)).astype(np.uint8)
        n, lab, stt, _ = cv2.connectedComponentsWithStats(holes)
        small = np.zeros(n, bool)
        small[1:] = stt[1:, cv2.CC_STAT_AREA] < 3000
        a = np.where(small[lab] & (holes > 0), 1.0, a)
        back = np.maximum(back, a)
        # the redraw's face sits a few px off the game head: the sliver of drawn skin between the hair and the
        # head (outside the head) is filled with back hair, so no gap line shows round the jaw and ears
        near = cv2.dilate((a > 0.5).astype(np.uint8), el(41)) > 0
        gap = (rgba[..., 3] > 128) & (head_a < 0.5) & near
        back = np.maximum(back, gap.astype(float))
    # back hair hidden behind the head except for a thin sliver along the head's soft edge read as a dark seam
    # down the neck (lead QC, fair men): slivers too thin to be real hair, and the back under them, go
    vis = ((back > 0.5) & (head_a < 0.95)).astype(np.uint8)
    body_ = cv2.dilate(cv2.morphologyEx(vis, cv2.MORPH_OPEN, el(11)), el(5)) > 0
    sliver = (vis > 0) & ~body_
    if sliver.any():
        kill = cv2.dilate(sliver.astype(np.uint8), el(9)) > 0
        kill &= (head_a > 0.02) | sliver
        kill &= ~body_
        back = np.where(kill, 0.0, back)
    if redrawn:
        # anti-alias the hair edge (hard mask steps showed along the face on the pixie): blur, then a steep ramp
        # so the shape stays where it is
        a = np.clip((cv2.GaussianBlur(a.astype(np.float32), (0, 0), 2.5) - 0.5) * 1.6 + 0.5, 0, 1)
    a_c = a if redrawn else curve_runs(a, base, head_a)
    if redrawn:
        # edge pixels are drawn half-mixed with the skin and recolour too light (a gold rim along jaw and neck,
        # lead QC v7): the outer band takes its colour from inside the hair
        edge = cv2.dilate((a < 0.5).astype(np.uint8), el(9)) > 0
        solid = (solid.astype(bool) & ~edge).astype(np.uint8)
    src_c = rgba
    if redrawn and BROW_HAIR.shape == solid.shape and BROW_HAIR.any():
        # a brow tail turned to hair keeps the hair colour around it, not the dark brow's (owner: residue on brows)
        solid = (solid.astype(bool) & ~BROW_HAIR).astype(np.uint8)
    if redrawn:
        # ChatGPT's paint grain shows as specks once lightened (image QC v7, blonde highlights): the source colour
        # is flattened first, shade edges kept
        sm = np.ascontiguousarray(rgba[..., :3])
        for _ in range(3):
            sm = cv2.bilateralFilter(sm, 15, 24, 12)
        src_c = np.dstack([sm, rgba[..., 3]])
    for hc, ramp in rp.HAIRS.items():
        if only and hc != only:
            continue
        if ramp is None and hc in rp.EXTRA_MIDS:
            ramp = rp.ramp(rp.EXTRA_MIDS[hc])
        if ramp is not None:
            # hair recolour only: no skin, no fade rebuild (the fade's skin end is transparent here)
            st2 = {k: v for k, v in st.items() if k != "fade"}
            col = rp.recolor(src_c, None, ramp, st2)[..., :3]
            if "fade" in st:
                m, proj, H = st["fade"]
                hcol = rp.hair_map(H[None, :], *st["hair_lum"], ramp)[0]
                col = np.where((m > 0.05)[..., None] & (st["w"][1] < 0.95)[..., None], hcol, col)
        else:
            col = src_c[..., :3].copy()
            if "fade" in st:
                m, proj, H = st["fade"]
                col = np.where((m > 0.05)[..., None] & (st["w"][1] < 0.95)[..., None], H, col)
        col = bleed(col.astype(np.uint8), solid) if solid.any() else col
        if redrawn:
            # 1-2 px lighter strand edges drawn by ChatGPT recolour into thin bright lines (lead QC v7): a small
            # median removes lines that thin and keeps every shape
            col = cv2.medianBlur(np.ascontiguousarray(col.astype(np.uint8)), 5)
            # pixels taken out of the solid set (old skin bits, brows) were filled flat from one neighbour and
            # showed as light squares in the braids (QC v8): blend them with the blurred hair around them
            if oldbits_r.any():
                ow = cv2.GaussianBlur(oldbits_r.astype(np.float32), (0, 0), 3)[..., None].clip(0, 1)
                col = (col * (1 - ow) + cv2.GaussianBlur(col.astype(np.float32), (0, 0), 6) * ow).astype(np.uint8)
            if BROW_HAIR.shape == col.shape[:2] and BROW_HAIR.any():
                bw = cv2.GaussianBlur(BROW_HAIR.astype(np.float32), (0, 0), 4)[..., None].clip(0, 1)
                col = (col * (1 - bw) + cv2.GaussianBlur(col.astype(np.float32), (0, 0), 5) * bw).astype(np.uint8)
            # and the grainy specks on light highlights (image QC v7, blonde) flatten; shade edges are kept
            for _ in range(2):
                col = cv2.bilateralFilter(col, 11, 18, 9)
        # nearest-pixel colour streaks over wide filled areas (long waves' old ear, lead QC): blur it there
        colb = cv2.GaussianBlur(col.astype(np.float32), (0, 0), 12)
        col = np.where((solid > 0)[..., None], col, colb)
        # the underlayer reads as the inside of the hairdo: the hair's shadow tone where no front hair is
        # one flat shadow tone (bleeding the nearest hair colour over large areas streaked)
        flat = np.median(col[solid > 0], axis=0) * 0.72 if solid.any() else col.mean((0, 1)) * 0.72
        fw = np.clip((0.5 - a) * 4, 0, 1)[..., None]
        shade = col * (1 - fw) + flat * fw
        cw = (CONT[0] | UNDER[0] | behind)[..., None].astype(float)
        if not redrawn:
            shade = shade * (1 - cw) + col * cw  # continued hair keeps the hair's own colour
        # (redrawn: hair under the head stays the shadow tone: its bright colour showed through the head's soft
        # edge as a gold rim along the jaw and neck, lead QC v7)
        # choke the soft front edge (lead QC: a light halo line where the hair meets the face)
        a_out = np.clip((a_c - 0.3) / 0.6, 0, 1)
        mk = lambda cc, al: np.dstack([cc.round().clip(0, 255).astype(np.uint8), (al * 255).round().clip(0, 255).astype(np.uint8)])
        if redrawn:
            # under the front's soft edge the back shows through: it takes the front's colour there, or a lighter
            # band reads as a rim along the jaw (image QC v7)
            fz = cv2.dilate((a_out > 0.01).astype(np.uint8), el(7)) > 0
            shade = np.where(fz[..., None], col, shade)
            # the gap strip between hair and head (drawn skin recoloured, lighter) and 1 px specks along the jaw:
            # within 12 px of the head the back takes the nearest solid front colour
            hm = (head_a > 0.5).astype(np.uint8)
            nh = (cv2.dilate(hm, el(25)) > 0) & ~(cv2.erode(hm, el(25)) > 0) & (back > 0)
            nh[:700] = False  # jaw, ears and neck only: the hairline above keeps its drawn shading
            core = (a_out > 0.95) & ~nh
            if core.any() and nh.any():
                fill = cv2.GaussianBlur(bleed(col, core.astype(np.uint8)).astype(np.float32), (0, 0), 4)
                w = cv2.GaussianBlur(nh.astype(np.float32), (0, 0), 3)[..., None]
                shade = np.where(nh[..., None], fill, shade)
                col = col * (1 - w) + fill * w
        yield hc, mk(col, a_out), mk(shade, back)


def job(args):
    base, f = args
    for hc, fr, bk in layers(base, f):
        for part, arr in (("front", fr), ("back", bk)):
            p = WEB / base / "creator" / "hair" / hc / f"{f.stem}_{part}.webp"
            p.parent.mkdir(parents=True, exist_ok=True)
            im = np.asarray(Image.fromarray(arr, "RGBA").resize((596, 1440), Image.LANCZOS)).copy()
            if part == "front":
                # last guard: stray islands on the face at game size (under 60 px, not joined to the hair)
                hg = np.asarray(Image.open(HD / base / "head.png").resize((596, 1440)))[..., 3] > 128
                n, lab, stt, _ = cv2.connectedComponentsWithStats((im[..., 3] > 76).astype(np.uint8))
                for i in range(1, n):
                    if stt[i, cv2.CC_STAT_AREA] < 60 and hg[lab == i].mean() > 0.5:
                        im[..., 3][cv2.dilate((lab == i).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0] = 0
            Image.fromarray(im, "RGBA").save(p, quality=90, method=4)
    return f"{base} {f.name}"


if __name__ == "__main__":
    from multiprocessing import Pool
    bases = [b for b in ("female", "male") if len(sys.argv) < 2 or sys.argv[1] in (b, "all")]
    pat = sys.argv[2] if len(sys.argv) > 2 else ""
    jobs = [(b, f) for b in bases for f in sorted((HD / b).glob("hair_*.png")) if pat in f.name]
    with Pool(5) as pool:
        for r in pool.imap_unordered(job, jobs):
            print(r, flush=True)
