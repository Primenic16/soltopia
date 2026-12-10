# Soltopia characters, flat 2D (the game's look)

Locked by the owner, 2026-12-10: "keep flat Bernie for the game. lock in new characters folder", then "make everyone 2d like this".

**Style:** simple flat 2D vector, NO outlines, flat colours with one soft lighter/darker shade, rounded simplified forms. Matches the Minimal UI and the flat props (`art/props/`).
**Reference for everyone: Bernie** (`bernie.png`). Match his proportions, head-to-body ratio, size and level of simplification; each character keeps their own build, face and every identifying detail from their locked comic sheet (`art/source/*_sheet_master*`).

| File | Who | Status |
|---|---|---|
| `bernie.png` | Bernie, lifeguard, World 2 (Wallets & Safety) | LOCKED (owner, 2026-12-10). The style reference. |
| `sollie.png` | Sollie the dodo, mascot | Drawn 2026-12-10, same design as `art/sollie_official.png`, only the rendering changed |
| `arnold.png` | Arnold the Gekko | Drawn 2026-12-10; owner spotted his shoulder missing beside the tablet, fixed (v1 in `raw/arnold_v1_missing_shoulder.png`) |
| `ellie.png` | Ellie, artist entrepreneur, World 1 | Drawn 2026-12-10 |
| `ali.png` | Ali, fisherman, World 3 | Drawn 2026-12-10 |
| `kim.png` | Kim, architect, World 4 | Drawn 2026-12-10 |
| `paul.png` | Paul, chess master, World 5 | Drawn 2026-12-10; v1 had lilac hair and a purple suit (kept as `raw/paul_v1_purple.png`), fixed to silver hair and charcoal suit |
| `ravi.png` | Ravi, on-chain explorer, World 6 | Drawn 2026-12-10; owner asked for shorter spikes pointing the other way (v1 in `raw/ravi_v1_long_spikes.png`) |
| `nathalie.png` | Nathalie, the rival | Drawn 2026-12-10; owner spotted a missing eyebrow, fixed |

- `*.png` here = transparent cut-outs. `raw/` = the image as generated, on a flat magenta or green key.
- Cut a raw image: key colour from the corners, flood-fill the edge-connected background at a tight tolerance (purple clothes sit close to magenta: use a green key for purple-heavy characters, magenta for green ones).
- Only full-body idle poses exist so far. The mood faces (`hello`, `think`, `cheer`, `wrong`, `proud`) and `face` icons used in `/play` still show the old comic art until each character gets a flat mood sheet.
- `lineup.jpg` = the whole cast side by side at Bernie's scale.
