# Soltopia characters, flat 2D (the game's look)

Locked by the owner, 2026-12-10: "keep flat Bernie for the game. lock in new characters folder", then "make everyone 2d like this".

**Style:** simple flat 2D vector, NO outlines, flat colours with one soft lighter/darker shade, rounded simplified forms. Matches the Minimal UI and the flat props (`art/props/`).
**Reference for everyone: Bernie.** Match his proportions, head-to-body ratio and level of simplification; each character keeps their own build, face and every identifying detail from their comic sheet (`art/archive/old_characters/source/*_sheet_master*`).
**Personality, not smiles (owner, 2026-12-10):** "they are all smiling and it breaks the vibe" and "vary their poses, make them dynamic". Each main pose shows the character's own attitude, at a different angle.

## Main poses (full body)

| File | Who | Attitude (owner's brief) | Notes |
|---|---|---|---|
| `bernie.png` | Bernie, lifeguard, World 2 | serious about security, frown, no smile | STOP hand, wide stance, faces left. v1 smiling and v2 same-pose in `raw/` |
| `ellie.png` | Ellie, artist entrepreneur, World 1 | (kept) playful | |
| `ali.png` | Ali, fisherman, World 3 | keep as is | |
| `kim.png` | Kim, architect, World 4 | clumsy | tripping, blueprints flying |
| `paul.png` | Paul, chess master, World 5 | proud | victory walk facing left, gold king raised |
| `ravi.png` | Ravi, on-chain explorer, World 6 | shades on, mysterious tech guy | crouched front-on, phone glow. Hair specks of v2 fixed |
| `dario.png` | Dario, the rival (player picks him or Nathalie) | cocky, same personality and flirt system as Nathalie | swagger walk, two-finger salute; cream long-sleeved island shirt rolled up on the forearms, charcoal vest, mint-strap watch on his LEFT wrist |
| `nathalie.png` | Nathalie, the rival | taunting | leaning in, beckoning; hand redrawn from the owner's reference photo (thumb out to the side) |
| `sollie.png` | Sollie the dodo, mascot | (kept) | |
| `arnold.png` | Arnold the Gekko | (kept) | shoulder fix, v1 in `raw/` |

Earlier versions of every redraw stay in `raw/` with a suffix saying what was wrong.

## Expressions (`moods/`), one mentor at a time

The five moments `/play` uses (`src/content/mentors.ts`): **hello, think, cheer, wrong, proud**. Waist-up, one image per expression, each in the character's own personality.

| Mentor | hello | think | cheer | wrong | proud | Status |
|---|---|---|---|---|---|---|
| Bernie | two-finger salute | scanning the horizon | rare grin, thumbs up | whistle + STOP hand | arms crossed, buoy on back | LOCKED 2026-12-10 |
| Ellie | wink + paintbrush wave | pencil on lips, sketchbook | paint-splash burst | paint smear cringe | shows her canvas, shades down | LOCKED 2026-12-10 |
| Ali | tips his straw hat, laughing | weighs a fish like a deal | catch of the day overhead | tangled in his own net | full net over his shoulder | LOCKED 2026-12-10 |
| Kim | over-eager wave, glasses slipping | chews pencil over blueprint | pencil flies out of her bun | coffee spilled on the blueprint | pushes glasses up, tiny house model | LOCKED 2026-12-10 (proud v1 had three arms, kept in `moods/raw/`) |
| Paul | grand invite to a game | studies a knight, chin on fist | flips the gold king | pinches his nose, fallen king | arms crossed, looks down his nose | LOCKED 2026-12-10 |
| Ravi | two-finger salute off his shades | phone glow, data in his lenses | rare grin, fist bump | red warning on his phone, 'nah' | hood up, arms crossed, glint | LOCKED 2026-12-10 (shades always on) |
| Nathalie | mocking bye-bye wave | scheming, twirls hair | haughty 'ohoho' laugh | tongue out, points at you | hair flip, chin up | LOCKED 2026-12-10: taunting set = flirt level 0 |
| Dario | smug lazy wave | bored eye-roll, arms crossed | sarcastic slow clap | 'too easy' shrug | lean-in smirk, straightens collar | LOCKED 2026-12-10: taunting set = flirt level 0, half-body like Nathalie (full-body versions in `moods/raw/dario_full_body/`); side by side in `dario_nathalie_level0.jpg` |
| Nathalie (warmer) | playful wink | impressed, chin on hand | blushing smile | blown kiss | promise: gift behind her back, beckons | LOCKED 2026-12-10: levels 1-3, flirts only with players who chose male or other; see `nathalie_conversion_sheet.jpg` and `src/content/rivalFlirt.ts` |
| Sollie (reactions) | right answer: fists up, sparkles | tip: hand on chin, light bulb | level-up: jumping, confetti | wrong: scratches his head, sweat drop | (main pose) | LOCKED 2026-12-10: flat redraws of the old stickers, `sollie_{correct,wrong,levelup,hint}.png`; trapped key green removed |
| Dario (warmer) | finger-gun wink | impressed, hand on heart, light blush | offers his hand, 'come here' | raised-eyebrow smile, chin on knuckles | mock bow presenting the door (end-game promise) | LOCKED 2026-12-10: flirt levels 1-3, flirts only with players who chose female; side by side in `dario_nathalie_warmer.jpg` |

## Files and tools

- `*.png` and `moods/*.png` = transparent cut-outs, 2048 px tall. `raw/`, `moods/raw/` = images as generated on a flat key (green, blue or magenta).
- `hd/` and `hd_raw/` (4x masters, about 5000 px) are not committed: rebuild them with Real-ESRGAN (`realesrgan-x4plus-anime`) on `raw/`, then `python3 tools/cut_character.py <name> [moods]`.
- Key choice: green for purple-heavy characters, blue for characters with green and purple (Ravi, Nathalie, Dario), magenta only for green characters.
- `lineup.jpg` = the whole cast side by side.
