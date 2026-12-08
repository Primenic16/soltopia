# Island map on the true Mauritius coast

ChatGPT cannot hold an exact coastline, so we lock its painting to real map data.

1. `render_guide.py <geojson>` — coastline from geoBoundaries (gbOpen MUS ADM0, CC BY 4.0, https://www.geoboundaries.org), drawn at 1024x1536 → `guide.png`, `mask.png`, `proj.json` (lat/lon → pixel).
2. `smooth_guide.py` — rounds the coast a little for the cartoon look → `geo/mask_smooth.png` + `guide_smooth.png` (the guide we upload to ChatGPT).
3. ChatGPT paints the island on the guide (style refs: art/sollie_main.webp, the land scenes).
4. `warp.py <painting> warped.png` — bends the painting so its coast lands on the true coast (middle stays rigid, only the edge bends).
5. `final.py warped.png out.png` — clips to the true coast and draws sand, lagoon, reef (none on the south coast), surf and waves in code.

Needs numpy, scipy, Pillow. Run from this folder (paths are relative).

## Landmarks (real places)
6. `landmarks.py` — real lat/lon of the 9 landmarks → pixel spots (`geo/landmarks_px.json`).
7. ChatGPT paints the island with terrain only (`art/map/island_terrain_v3.png`) and, separately, a 3x3 sticker sheet of the landmarks (`art/map/landmarks_sheet.png`).
8. `cutout.py sheet.png outdir name1,...,name9` — cuts the stickers (grid order) → `art/map/landmarks/`.
9. `place.py island_terrain_true.png out.png` — puts each sticker on its real spot (small nudges only where two would overlap: Market/Citadelle, Chamarel/Le Morne) → `geo/placed.json`.

## Line weight rule
Icons on the map are shown about 130 px wide on a 1024 px map whose outlines are 3–5 px. So landmark art must be drawn as **chunky map icons** with outlines about 1/25 of the icon's width and nothing smaller than 1/12 of it (`art/map/landmarks_icons.png`). Detailed stickers (`landmarks_sheet.png`) end up with ~1.5 px lines and look wrong next to the map; keep those for bigger uses (land scenes, cards).
