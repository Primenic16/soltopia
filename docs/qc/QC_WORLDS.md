# QC log: Soltopia world backgrounds

Newest at the top. Standard: [QC_WORLDS_STANDARD.md](QC_WORLDS_STANDARD.md). Packs: `~/Downloads/soltopia_qc/<image-stem>/`.

---

## world3_mf_path_v1 (2026-12-10): FIX (seam)

- Lovely style and tech; calm boardwalk centre column.
- FAIL: does not repeat. The top shows sky, lighthouse and harbour horizon, so stacked copies cut sky across the boardwalk (seam diff 81 vs typical 9). Sent ChatGPT a fix: no sky or horizon, boardwalk runs off both edges, matching top and bottom. Kept as `art/source/worlds/world3_mf_path_v1_seamfail.png` (could still serve as a one-off top banner).

## world3_mf_scene_v2 (2026-12-10): PASS, installed

- Source: ChatGPT (primenic16), second version with crypto tech on every stall. Master `art/source/worlds/world3_mf_scene_master.png` (1536x1024); 4K `world3_mf_scene_4k.png` (3840x2560, Real-ESRGAN anime 4x then resized); in-game `public/art/v2/worlds/world3_mf_scene.webp` (2400x1600), slot `mf.diorama`.
- Style matches the sheets: dark outlines, flat colours. The flatness flag (0.37) comes from the requested neon glows, not drift.
- Crypto native: yes. Solar roofs, delivery drone, pay pads, pixel pay screens, holo price tags, smart scale, token jar and dispenser, smart lockers, live-chart board, boat antennas and screens.
- No people, no text, no logos. Calm lower third (boardwalk), free spot left of centre.
- Minor, accepted: a tiny pink smudge on the drone's side; slightly blurry centres on the two pixel pay screens; boat masts read a little like crosses.

## 2026-12-10 · Tool test on stand-ins (not world images)

- `art/map/lifeguard.png` run as a World 2 path, and `art/map/landmarks_sheet.png` run as a World 3 scene, to prove the tool. Packs in `~/Downloads/soltopia_qc/_standin_path/` and `_standin_scene/`.
- All outputs were produced and checked by eye. Flags fired as expected: seam (sky on top, sand at the bottom: diff 111 vs typical 3), busy centre bands 3-6 (tower), lower third busy and subject off-centre on the landmark grid.
- `--fix-seam 60` wrote `seam_fixed.png` (1024x1476).
- The zoom crops caught a real artifact on the stand-in: the lifebuoy in cell B2 has a mushy "V" mark in its hole. That is the level of detail every world image gets checked at.
- Waiting for the first image: `world3_mf_scene.png`.
