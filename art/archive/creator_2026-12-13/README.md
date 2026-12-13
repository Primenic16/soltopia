# Archived: the dress-up creator (2026-12-13)

The owner replaced the layered creator with 19 ready-drawn characters ("delete all. keep the 19 characters").
Following the project rule "never delete art, archive it", the creator's game copies moved here and no longer ship:

- `public/art/flat/player/` — bald bodies per skin and build, hair, brows, heads, the old full/happy/think/cheer poses.
- `public/art/flat/shop/clothes/` — clothes layers and shop thumbnails.

The clothes catalogue data moved to `src/content/outfits.json` (the save migration still reads prices from it to refund
clothes bought with $TOPIA). The creator code (`Creator.tsx`, `ClothesShop.tsx`, `playerLook.ts`) stays behind CAST_READY.
Source art lives on the `creator-heads` branch (archived there by the designer, e18bc421).
