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
| `src/lib/mapLayout.ts` | Island geometry: coast, land bands, stop positions, Sollie's road |
| `src/components/island/` | The island art (SVG), candle stops, the map with Sollie and the camera |
| `src/components/LessonScreen.tsx` | Placeholder lesson player |
| `src/lib/progress.ts` | Progress in localStorage (Supabase later) |
| `art/` | Source art. `python3 tools/prepare_art.py` makes the light web copies in `public/art/` |

Secrets go in `.env.local` only (gitignored). Never commit an API key.
