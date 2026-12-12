# Player character creator (DRAFT plan, 2026-12-11)

Owner, 2026-12-11: "NO NO SOLLIE IS THE GUIDE. WE NEED A FEMALE AND MALE CHARACTER DESIGNER." The player is their own hero, female or male. Sollie stays the guide. $TOPIA shop items go on the player.

## What exists in code

- **Avatar picker:** `src/lib/avatar.ts` and `src/components/Avatar.tsx` (on `main`). The player picks a preset or uploads a photo.
  - Choices are stored as `{kind:"preset",id}` or `{kind:"photo",data}` under `soltopia.avatar.v1`.
  - The presets are tiny SVG faces drawn in code (64x64), not the flat 2D cast style.
- **Gender:** `profile.gender` is already asked in onboarding (`PlayShell.tsx`) and on `RivalScreen.tsx`. It picks the rival through `rivalFor(gender, rival)`.
- **Proposal:** the creator sets that same `profile.gender` (female → female base and Dario; male → male base and Nathalie). It saves a new `{kind:"character", ...}` choice next to the existing two.

## Bases (drafts)

| | File | Look |
|---|---|---|
| Female | `art/characters_2d/player/drafts/player_female_v1.png` | 22, average height, slim athletic, oval face, ponytail |
| Male | `art/characters_2d/player/drafts/player_male_v1.png` | 22, average height, lean athletic, defined jaw, short textured hair |

- **Starter outfit (both):** white tee, denim shorts, white sneakers, coral wristband on the LEFT wrist.
- **Each sheet:** full body plus three expressions: happy, thinking, cheering.

## Creator layers

The art is flat colour with one shade per colour, so colours can be swapped in code without redrawing.

| Layer | Options | How |
|---|---|---|
| Skin tone | 8: porcelain, fair, light, warm tan, olive, medium brown, deep brown, very dark | Palette swap of the skin base and skin shade colours in the base art. |
| Face shape | 3: oval, round, square | Three head drawings on the same neck point. |
| Eyes | 4 shapes × 5 colours (brown, dark brown, hazel, green, grey) | Eye layer; iris colour by palette swap. |
| Hair style | **10 per base** (owner, 2026-12-11). Female: low ponytail, sleek bob, long waves, curly afro, box braids, pixie, space buns, curtain-bang shag, side braid, short coils with fade. Male: textured short, buzz cut, curly top with fade, shoulder locs, man bun, side part, afro, slicked back, long wavy surfer hair, mohawk-lite. Sheets: `player/drafts/hair_female_v1.png`, `hair_male_v1a.png` (pick; alternate `hair_male_v1b.png`) | Back-hair and front-hair layers drawn on the base head. |
| Hair colour | 8: black, dark brown, brown, auburn, ginger, blonde, platinum, pastel pink | Palette swap of hair base and hair shade. |
| Body build | **4 per base** (owner, 2026-12-11). Female: slim, athletic, curvy, plus-size. Male: slim, athletic, broad/muscular, plus-size. Sheets: `player/drafts/builds_female_v1.png`, `builds_male_v1.png` | Separate body drawing per build, same height, head and pose. Every outfit needs a version per build (8 shop items × 4 builds × 2 bases = 64 outfit cuts), so shop items may launch on fewer builds first. |

**Order (back to front):** back hair → body (skin) → outfit bottom → shoes → outfit top → head (face shape) → eyes → front hair → hat or accessory.

**Production risk:** ChatGPT cannot draw layers that line up pixel-perfect. The plan:
1. Lock one front pose per base.
2. Generate each option set as one sheet on the bald base head (e.g. six hairstyles on the same head).
3. Cut each option out and line it up on the base by hand or with a script.
4. QC every cut on dark and light backgrounds.

The expressions (happy, thinking, cheering) are separate waist-up pictures. They use the same palette swaps, but hair options would need redrawing for each expression. **Hackathon proposal:** keep the full creator on the full-body view and show the expression busts with the default hair only, or draw expressions as face-only layers. The owner decides.

## $TOPIA shop items, on the player (DRAFT, 8)

$TOPIA is in-game points only, with no real value.

| # | Item | Slot | Ties to |
|---|---|---|---|
| 1 | Harbour captain: white captain hat with a gold band + blue/white striped top | hat + top | Ali's harbour |
| 2 | Lifeguard: red visor + red rash vest with a white cross | hat + top | Bernie's beach |
| 3 | Atlas explorer: tan pith helmet + khaki vest + map satchel | hat + top + accessory | The Lost Atlas |
| 4 | Chess club: black blazer with a small gold king pin | top | Paul |
| 5 | Night coder: purple hoodie with mint drawstrings + headphones round the neck | top + accessory | Ravi's lookout |
| 6 | Paint-splash overalls + bandana | top/bottom + hat | Ellie's studio |
| 7 | Festival: flower lei + bright floral island shirt | top + accessory | island festival |
| 8 | Gala night: evening dress (female) / tux jacket and bow tie (male) | full outfit | the rival's secret door |

Prices, rarity and unlock rules are for the UI and lesson sessions.

## Option sheets status (2026-12-11)

- `hair_female_v1.png`, `hair_male_v1a.png`/`v1b.png`, `builds_female_v1.png`, `builds_male_v1.png` drawn; board `creator_options_v1.jpg`. Sent to image QC.
- QC fixes done: `player_female_v2.png` (five-finger left hand, wristband on her right wrist everywhere); `player_male_v2.png` (wristband added in the thinking bust; cheer bust pasted back from v1 because the edit dropped its band; raw edit kept as `player_male_v2_raw_no_cheer_band.png`); `builds_male_v2.png` (base face locked).
- Hair sheets: heads are not aligned between cells (QC); register each hair layer to the base by eye centre and eye gap when cutting. `hair_male_v1b.png` rejected by QC (female lashes).

## HD cut-outs (owner approved, 2026-12-11: "Approve, cut them")

Made with `python3 tools/cut_player.py` (player) and `python3 tools/cut_player.py islanders`. No redraw on a green key: the QC-passed lilac sheets separate cleanly (every white in the art is warm, the lilac is cool). 4x Real-ESRGAN masters go to `hd/` (not committed); game files are 2048 px tall.

- `player/female.png`, `player/male.png`: default full body. `player/moods/<base>_{happy,think,cheer}.png`.
- `player/creator/<base>/build_<build>.png` + `hair_NN_<style>.png`: all on one 848x2048 canvas (widened from 768 on 2026-12-11 so the plus build's thumb is not clipped; web files 596x1440). Draw the build, then the hair layer on top at (0, 0). The build has its head removed above the neck line; the hair layer carries face, hair and neck, registered by eye centre and eye gap (per-style numbers in `layout.json`). Every hair layer fits every build of its base.
- `islanders/<name>.png` and `islanders/moods/<name>_{worried,relieved,thankful}.png` for lea, kemi, ben, mia, tomas, cousin, buyer.
- Known: the hair-sheet face is a little wider than the build sheets' face, so heads read slightly bigger than the original build heads. Busts keep the default hair (hackathon scope).

## Skin tones and hair colours (owner request, 2026-12-11)

Made with `python3 tools/recolor_player.py` (`--force` rebuilds all; `--board <png>` writes a check board). Colours are remapped in code from the 4K masters, so shapes, edges and alpha are exactly the cut-outs. This replaces the UI's in-browser recolour (QC 2026-12-11).

- Skin works in HSV: hue and saturation shift (so pale tones keep warm shadows), value scales. Dark tones step shadows down in luminance of their own hue, so deep neck shadows don't go rust-red.
- Hair maps by lightness onto a 3-colour ramp. Fades (stubble over skin), their light end and every hair/skin edge are rebuilt as a mix of the chosen hair and skin, so no fade reads grey or lilac and no edge goes dark (QC cdb258c). Below the source saturation, skin scales its saturation instead of shifting it, so pale tones never go grey.
- Brows stay their drawn dark colour whatever the hair colour (owner, 2026-12-12). The female left brow is drawn tucked under the fringe in every style ("one eyebrow got cut off"): the right brow is mirrored above the left eye, under the fringe. The male right brow touches the temple hair: it is split from the hair and kept dark.
- Nape hair under the ear (short male styles) follows the hair colour (owner: it stayed dark on light colours).
- Eyes, lashes, mouth, whites, the coral wristband, clothes and shoes don't change.
- Neck seam fix: each build gets a flat-colour bridge from the head's neck to its own neck, and the head's neck skin fades out over it (no notch on any build or tone). Female builds run the bridge in straight lines to the widest row of their own shoulder flare (QC cdb258c: the head's neck sits ~40 px right of the builds' necks).
- Skin tones (9): `porcelain`, `fair`, `light`, `golden` (original), `warm`, `tan`, `brown`, `deep`, `ebony`.
- Hair colours (11): `black`, `dark_brown` (original), `brown`, `auburn`, `ginger`, `blonde`, `platinum`, `silver`, `pink`, `blue`, `mint`.
- Game files: `public/art/flat/player/<base>/creator/<skin>/build_<build>.webp` and `.../<skin>/<hairColour>/hair_NN_<style>.webp`. The head layer carries the face, so it changes with the skin as well as the hair colour. The same 596x1440 canvas and stacking order as before. `layers.json` lists `skins`, `hairColours`, the defaults and the path pattern.
- Only the web files are stored (2 bases × 9 skins × (4 builds + 11 colours × 10 styles) = 2052 files); the tool rebuilds them from the masters.

## Hands (owner request, 2026-12-11: "the hands are not good. use references")

The builds had stiff, spread "starfish" hands. Redrawn in ChatGPT (references: the approved Bernie and Ali flat style), only the hands changed: relaxed at the sides, palms in, fingers together and gently curved, thumb in front, five countable fingers. Prompt: `art/characters_2d/player/drafts/hands/builds_hands_PROMPT.md`.

- Raw edits: `drafts/hands/builds_female_hands_v2.png`, `builds_male_hands_v1.png`. `tools/align_sheet.py` scales each figure back onto the original frame (head top to shoe bottom, centred on the head) so every hairstyle still registers: `drafts/builds_female_v2.png`, `builds_male_v3.png` (the cutter now reads these).
- The cutter keys small closed gaps on the builds (`pocket_min=5`); `clear_hand_gaps` paints the pale thumb-gap slivers in the surrounding skin and closes tiny see-through holes in the hands (QC cdb258c).
- Old build cuts archived in `art/characters_2d/player/archive/builds_old_hands_2026-12-11/`.
- Clothes: the hands live on the body layer, so every outfit gets the fixed hands. The body-only redraw for clothes must start from these sheets; sleeves only cover the wrist. The wristband becomes its own accessory layer then.

## Clothes (next, needs ChatGPT)

The build layer has skin and the default tee/shorts/trainers baked together. For clothes the plan is a body-only build per base and build (plain swimwear, so the shop outfits sit on top), cut on the same canvas and recoloured for skin the same way, plus one outfit layer per item between the body and the head. Needs a ChatGPT redraw of the builds sheets; waiting for its usage limit.
