# Topia shop art

**Owner request, 2026-12-11** (relayed by the UI session): players buy Topia in three quantities, as three chests that each hold a different kind of Topia. Topia buys things on the island, including clothes for their character. Prices and copy are the owner's call: every price, amount and line of copy here is a placeholder.

**Open question for the owner, raised by the UI session:** if Topia is sold for real money and is also the $TOPIA crypto token, legal and app-store rules apply. Nothing here decides that.

## Chests (v1, waiting for QC)

| Size | Holder | Inside when open |
|---|---|---|
| Small | Woven palm-leaf basket box, shell on the lid | A handful of gold wave coins |
| Medium | Driftwood chest, rope handles, purple-to-mint light strip | Coin stacks + 3 purple-mint Topia crystals |
| Large | Teak treasure chest, shell and coral trim, glowing strip and status light | Overflowing coins, crystals and a big golden wave pearl, sparkles |

The coins use the official $TOPIA design: a gold coin with one curling wave (logo 67).

- Sheet: `art/props_2d/shop/drafts/topia_chests_v1.png`. Prompt: `drafts/topia_chests_PROMPT.md`.
- Cut-outs: `art/props_2d/shop/chest_<small|medium|large>_<closed|open>.png`, at 2x the sheet size so the sizes keep their relative scale. 4x masters are in `hd/` (not committed).
- Web: `public/art/flat/shop/chest_*.webp` (the large open chest is about 816 px tall).
- Tool: `python3 tools/cut_chests.py` (the character cutter with `keep_warm=True`, so pale warm shapes like the shell lobe are never taken as halo).

## Shop mock-up (v1)

`docs/shop/shop_mock.html`, board `docs/shop/shop_mock_v1.png`, phone width 390 px, Purple Minimal style. It has a Topia balance bar, the chest row with blank amount and price pills, and the island store. The store has a try-on figure (the real creator layers) with Clothes, Hats and Items tabs, outfit slots, and a "For your island home" row. Design board only: the UI session builds the real screen.

## Clothes that fit the creator (next)

Plan: each outfit is a redraw of the body-builds sheet (`art/characters_2d/player/drafts/builds_<base>_*.png`) with only the clothes changed: same poses, same positions. `tools/cut_player.py` then cuts it on the same 848x2048 creator canvas, so the outfit layer replaces the build layer and every hairstyle still sits on top. First a test outfit to prove the registration; then the set. Hats would need their own layer above the hair, and come later.
