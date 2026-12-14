# Cuts, 2026-12-14

The owner stripped the game to its core: learning, battle, story, CoinGecko.
Decision table: `docs/CUT_DECISIONS_2026-12-14.md`.

Everything removed from the app lives here, unlinked. Nothing was deleted.
This folder is excluded from TypeScript (`tsconfig.json`) and from the build.
To bring something back, move it to its old path (listed below) and relink it.

## What moved where

| Item | Was at | Now |
|---|---|---|
| 1–5 Onboarding (trick question, roast, age, goal, level, daily time; story chapters auto-show) | `src/components/play/PlayShell.tsx` (`Onboarding`) | `PlayShell_onboarding_before.tsx`, `StoryIntro_before.tsx` |
| 4 Mission 1.1 opening cards | `content/campaign/.../cb-01-money.json` | `docs/curriculum/drafts/cb-01-cut-2026-12-14.json` |
| 6 Daily Quest | `src/app/play/quest`, `src/app/api/quest`, `QuestScreen.tsx`, `src/lib/quest.ts`, `tests/quest.test.ts` | same paths under `src/`, `tests/` here. The save keeps `quests` and `applyQuest` so old saves load. |
| 9 Arena "Find a player" card | `ArenaScreen.tsx` | the markup is below |
| 10 Skip test | `src/app/play/[world]/test`, `PlacementRoute.tsx`, links in Map, World and the mission "ask" cards | same paths here. Save data (`placement`) and unlocks from passed tests stay. |
| 11 Old island app (`/old`) | `src/app/old`, `src/components/Home.tsx`, `LessonScreen.tsx`, `land/`, `island/`, `src/data/`, `src/lib/progress.ts` | same paths here. Its art in `public/` is untouched. |
| 13 What you'll learn | `src/app/play/learn`, `LearnScreen.tsx`, `src/lib/campaign/outline.ts` | same paths here |
| 19 Shop clothes | `ClothesShop.tsx`, the clothes branch of `ShopScreen.tsx` | `ClothesShop.tsx`, `ShopScreen_before.tsx`. `content/outfits*` stays (saves may hold outfits). |
| 20 Meet the cast | `src/app/play/cast`, `CastScreen.tsx` | same paths here |

### Item 9, the PvP card markup

```tsx
<div className="arena__mode arena__mode--pvp" aria-disabled>
  <b>Find a player</b>
  <span>Battle real players. Coming soon: it needs sign-in with X.</span>
  <ModeArt srcs={["/art/flat/players/00_alex.webp", "/art/flat/players/00_sam.webp"]} />
</div>
```
