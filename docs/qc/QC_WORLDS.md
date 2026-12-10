# QC log: Soltopia world backgrounds

Newest at the top. Standard: [QC_WORLDS_STANDARD.md](QC_WORLDS_STANDARD.md). Packs: `~/Downloads/soltopia_qc/<image-stem>/`.

---

## 2026-12-10 · Tool test on stand-ins (not world images)

- `art/map/lifeguard.png` run as a World 2 path, and `art/map/landmarks_sheet.png` run as a World 3 scene, to prove the tool. Packs in `~/Downloads/soltopia_qc/_standin_path/` and `_standin_scene/`.
- All outputs were produced and checked by eye. Flags fired as expected: seam (sky on top, sand at the bottom: diff 111 vs typical 3), busy centre bands 3-6 (tower), lower third busy and subject off-centre on the landmark grid.
- `--fix-seam 60` wrote `seam_fixed.png` (1024x1476).
- The zoom crops caught a real artifact on the stand-in: the lifebuoy in cell B2 has a mushy "V" mark in its hole. That is the level of detail every world image gets checked at.
- Waiting for the first image: `world3_mf_scene.png`.
