# Soltopia: broken and restored spots on each world map (2026-12-11)

Each mission is a favour for an islander. Helping fills the Help meter, pays $TOPIA (in-game points only) and fixes one spot in that world's scene. The final test fixes the world's landmark.

**Spot names come from the lesson session** (source of truth, draft): `docs/curriculum/HELP_LOOP_DRAFT.md` and `help_loop_draft.json` on `lessons-depth` (1bbbad8). Each mission has a fix spot and a broken → restored line; the mastery is the mentor's landmark fully restored. The art uses those names so art and text match.

**How the art works (updated 2026-12-11).** Most fix spots (parcel desk, postcard stand, toll booth, launch ramp…) are not in the locked world scenes, so the locked scene can't simply be the restored state.
1. **Restored scene:** an EDIT of the locked scene (same place, camera, light, flat 2D no-outline style) that adds every fix spot of that world in its restored look.
2. **Broken scene:** an EDIT of the restored scene that only breaks those spots (QC tip: edits line up, fresh generations don't).
3. Align, then cut each spot as a feathered patch (`public/art/flat/worlds/<world>/broken/<missionId>.webp` + its box). The game lays the broken patch over the restored scene until that mission is cleared.
4. Both scenes upscaled to 4K before locking; every pair goes to image QC and nothing ships before PASS. Run `tools/qc_art.py <broken> --pair <restored> --ref <locked 4K world scene>` (`--ref` checks the scene's own style, not the character rule), and also `<restored> --pair <locked scene>`: everything but the new fix spots must match (≥85% unchanged lines, no shift).
5. The owner sees World 1's before and after first. The restored scenes replace the locked world scenes only with the owner's OK.

An earlier draft of this file picked spots from objects already in the scenes; it is replaced by the lesson session's list.
