# QC standard: Soltopia world backgrounds

Applies to every image from `docs/CHATGPT_WORLDS_BRIEF.md`: the 6 world scenes (`world{N}_{id}_scene.png`, 3:2), the 6 path backgrounds (`world{N}_{id}_path.png`, 2:3) and the island map (3:2).
Verdicts go in [QC_WORLDS.md](QC_WORLDS.md), newest at the top.

## How to run

```bash
python3 tools/qc_world.py ~/Downloads/world3_mf_scene.png
```

- `--kind scene|path` and `--world N` are guessed from the file name; pass them if the name is different.
- Pack goes to `~/Downloads/soltopia_qc/<image-stem>/`. The source image is never changed.
- Path images: add `--fix-seam 60` (about 3-6% of the height) to also get `seam_fixed.png`, a cross-faded copy that tiles. Use it only when both edges are plain ground or water, and check `02c_seam_fixed_stack.png` for ghosting.
- The automatic flags are hints. **Every zoom sheet (`05_zoom_*.png`) is looked at by eye.** No PASS without that.

Pack contents: `01_overview` (zones + grid labels A1...), `02_seam_stack` / `02b_seam_zoom` (path), `03_style_compare` (image | game today | mentor sheet), `04_palette`, `05_zoom_NN` (crops at up to 3x), `report.md` / `report.json`.

## Mentor per world

| N | Mentor | World | Mentor colours | Must-have props |
|---|---|---|---|---|
| 1 | Ellie | art market | purple, mint, sunny yellow, white | easels, abstract paintings, paint splashes, striped awnings, flower pots |
| 2 | Bernie | lifeguard beach | red, yellow, white, turquoise | red-yellow tower, red flags, rescue cans, buoys, shield/padlock lockers |
| 3 | Ali | harbour fish market | blue, white, straw yellow, tan | wooden stalls, ice crates, fish baskets, nets, small blue boats, holo price board (arrows/bars only) |
| 4 | Kim | architect studio | cream, purple, gold, denim blue | drafting tables, blueprints, scaffolding, crane, candlestick-shaped towers |
| 5 | Paul | chess garden | black, white, purple, gold | chessboard floor, stone pieces (knight up front), bench, sea below |
| 6 | Ravi | neon tech district | black, purple, mint, white | chained glowing cubes, server towers, shape-only screens, LED palms, dusk sky |

## Checklist

Each line is a check. **Hard** lines decide REDO or FIX on their own.

### A. Format (automatic)
1. Aspect: scene/map 3:2, path 2:3 (±2%). Off → crop if nothing important is lost, else FIX.
2. Size: long side ≥ 1500 px, or plan the Real-ESRGAN x4 upscale (`cd ~/glenalia_tools/realesrgan && ./realesrgan-ncnn-vulkan -i in.png -o out.png -n realesrgan-x4plus-anime`). Not a fault in itself, just a step to note.
3. Fully opaque, no transparent pixels.

### B. Style match to the sheets (`03_style_compare`, zooms)
4. **Hard.** Bold sticker style: thick, clean outlines in deep purple-black `#1c1030`, the same weight as the mentor sheet. Report `line colour` should be close to ink (distance < 70). Black, brown or missing outlines = drift.
5. **Hard.** Flat colours with one shadow tone. No painterly brushwork, 3D render, soft anime shading or gradients inside objects (sky gradient is fine). `flatness` far below the references is a warning.
6. Looks like the same game as `app_island_look.png`: bright, friendly, readable shapes.

### C. Content rules (zooms, by eye)
7. **Hard.** No people, animals or characters, including silhouettes, reflections, figures in windows, and fish that read as living animals (fish on ice in a market are props and are OK).
8. **Hard.** No text: no letters, numbers, logos or readable signs. Look hard at every sign, board, screen, flag, crate, boat hull, awning and price tag. Scribble that looks like writing counts as text.
9. **Hard (owner, 2026-12-10).** Soltopia must look TRULY crypto native: several crypto-tech items clearly visible, not one small touch. Look for pay pads on every stall, pixel-pattern pay screens, holographic price tags and boards (shapes only), glowing coin tokens, smart devices (scales, lockers, drones), LED strips and solar panels. One pay pad and one board = FIX.
10. The mentor's colours (table above) are clearly there; `04_palette` mentor row helps.
11. The mentor's must-have props are there and correct.

### D. AI artifacts (zooms, by eye, every crop)
12. **Hard.** No melted or mushy props (pads, coins, boats, nets, rope, easels, chess pieces...).
13. No objects merging into each other, no props that float or are cut by another object illogically.
14. No broken perspective (pier planks that change direction, stalls with impossible roofs, tilted horizon).
15. No smudges, blurred patches, noisy texture or half-erased shapes.
16. No warped repeats: repeated items (crates, planks, posts, tiles) keep their shape and spacing.
17. Symbols are clean: coins round, arrows and bars straight, chess pieces readable.

### E. Layout: scene (`01_overview`)
18. Main subject inside the phone-safe middle 60% (yellow box).
19. Lower third (mint band) calm: sand, floor, water, path. No busy props where buttons and speech bubbles sit.
20. Clear standing spot left of centre for the mentor (purple box): open ground, no tall prop in it.

### F. Layout: path (`01_overview`, `02_*`)
21. **Hard.** Centre column (middle 50%) calm: soft light ground, sand, water or tiles. Red bands on the overview = busy spots. World 6 is the exception: dark walkway, light labels.
22. **Hard.** Top and bottom edges join: see `02_seam_stack` and `02b_seam_zoom`. A hard line or an object cut at the join → FIX (or `--fix-seam` if the edges are plain).
23. The world lives on the left and right edges, varied from top to bottom so the repeat is not obvious.
24. Optional trail down the centre is faint, not a second path line.

## Scoring

Each image scores out of 100:

| Block | Points |
|---|---|
| A. Format | 5 |
| B. Style match | 25 |
| C. Content rules | 25 |
| D. AI artifacts | 25 |
| E/F. Layout | 20 |

Take points off per fault, more for big or central faults.

## Verdict

- **PASS**: no Hard fault, score ≥ 85. Ready for the game (after upscale if needed).
- **FIX**: one or more local faults that ChatGPT can repair in an edit, or score 60-84. List each fault with its grid cell (for example `C3`) and write a ready-to-paste correction prompt.
- **REDO**: style drift (4 or 5), people or animals all over, layout wrong (subject off-centre, busy centre column everywhere), more than ~5 local faults, or score < 60. Regenerate from the brief, with a short note on what went wrong.
- Three FIX rounds on the same image without a PASS → REDO (patches after 3 tries → fresh image).

## Correction prompt template (FIX)

Paste in the same ChatGPT chat, with the image attached:

```text
Edit this image. Keep everything else exactly the same: style, outlines, colours, layout, size.
Change only:
1. [area, e.g. "the stall sign at the lower left"]: [what is wrong] → [what it should be, e.g. "remove the letters; leave a plain blue board with a simple fish icon"].
2. ...
No people, no animals, no text, letters or numbers anywhere. Same 3:2 (or 2:3) format.
```

For a path seam: "Make the top 5% and the bottom 5% of the image the same plain [planks/sand/water] at the same height and colour, with no objects crossing the top or bottom edge, so the image repeats vertically without a visible line."

## Never

- Never delete art. Rejected images go to an `archive/` folder with `_rejected` or `_vN` in the name.
- Never show the owner a verdict without the key images side by side.
