# Soltopia

A playful trading school on Solana. Learn to read charts in short lessons with Sollie the dodo, then prove it on real, live market data.

Data powered by [CoinGecko](https://www.coingecko.com).

Plans: `STRUCTURE.md`, `CURRICULUM.md`, `CHARACTERS_CHATGPT.md`.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. Works on phone and desktop widths; installable as a PWA (`src/app/manifest.ts`).

## Where things are

| Path | What |
|---|---|
| `src/data/curriculum.ts` | The 5 lands, units and steps (from `CURRICULUM.md`) |
| `src/data/cast.ts` | The locked cast of 10 |
| `src/data/landArt.ts` | Which land scenes exist, pin spots on the island picture, side characters per land |
| `src/components/land/` | Two map levels: `IslandScreen` (whole island, clouds over lands not reached) and `LandScreen` (one land, scroll down the path) |
| `src/components/island/` | Candle stops and small SVG props |
| `src/components/LessonScreen.tsx` | Placeholder lesson player |
| `src/lib/progress.ts` | Progress in localStorage (Supabase later) |
| `art/` | Source art. `python3 tools/prepare_art.py` makes the light web copies in `public/art/`. Land scenes from ChatGPT go in `art/map/` and `python3 tools/prepare_scenes.py` upscales them into `public/art/lands/` |

Secrets go in `.env.local` only (gitignored). Never commit an API key.
