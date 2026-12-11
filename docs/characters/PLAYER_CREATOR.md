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
| Hair style | 6 per base (e.g. female: ponytail, bob, long waves, curly afro, braids, pixie; male: textured short, buzz, curls, locs, man-bun, side part) | Back-hair and front-hair layers drawn on the base head. |
| Hair colour | 8: black, dark brown, brown, auburn, ginger, blonde, platinum, pastel pink | Palette swap of hair base and hair shade. |
| Body build | 2 per base (slim, broad/curvy) | Separate body drawing. Every outfit needs a version per build, so start with 1 and add the second later. |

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
