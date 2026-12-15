# Soltopia

**Learn crypto by playing.** Soltopia is a story game for crypto beginners. Every lesson and fight is built on **live CoinGecko market data**, with no real money involved.

- **Play:** https://soltopia.live/play (phone or desktop, free, no sign-up)
- **Built for:** Long Tail, a Solana hackathon by CoinGecko × Superteam (Dec 2026)
- **Data:** [CoinGecko API](https://www.coingecko.com/en/api)

- **Demo video (2:09):** https://youtu.be/RBDw0Kk5O2I
- **Built during the hackathon:** the first commit is from 8 Dec 2026. Everything here was built in the Long Tail build window.

| Story intro | Live CoinGecko question | Arnold's Big Screen | Token full check |
|---|---|---|---|
| ![Story intro](docs/screenshots/01_welcome_story_intro.jpg) | ![Live CoinGecko question](docs/screenshots/05_live_coingecko_question.jpg) | ![Big Screen market tabs](docs/screenshots/08_bigscreen_market_tabs.jpg) | ![Solana token full check](docs/screenshots/10_bigscreen_full_check.jpg) |

> Practice only. No real money, no trading, no financial advice. `$TOPIA` is game money: you earn it by playing, you can't buy it, and it has no real value.

## What you do in the game

One night, hooded raiders rug the islanders of Soltopia. You wash up on the beach, and Sollie the dodo patches you up. Then you help him find the culprits.

- **6 worlds, 6 mentors:** crypto basics, reading charts, market fundamentals, risk and strategy, wallets and safety, and Solana on-chain. Each world has short missions, and most of them end in a question built on live data.
- **Arena:** quick 10-second questions on the live market. Beat each world's mentor to win `$TOPIA`.
- **Daily Rival:** one new live-market challenge every day.
- **Arnold's Big Screen:** a market screen inside the game. It has tabs for top, trending, gainers, most traded and new, for both coins and Solana tokens. Tap any coin for a free info card, or paste a contract address (Solana, Base or Ethereum) to look it up. A paid-in-`$TOPIA` full check shows liquidity, holders and risk flags.
- **Characters, chests and share cards:** spend `$TOPIA` in the shop, open chests, and share a result card to X.

## Run it locally

You need Node 20 or newer (built on Node 24) and a CoinGecko API key.

```bash
git clone https://github.com/Primenic16/soltopia.git
cd soltopia
npm install
cp .env.example .env.local     # then put your CoinGecko key in .env.local
npm run dev
```

Open http://localhost:3000/play.

`.env.local`:

| Variable | Value |
|---|---|
| `COINGECKO_API_KEY` | Your key. It is server-side only and never sent to the browser. |
| `COINGECKO_API_PLAN` | `pro` for a paid or Pro key, `demo` for a free Demo key |
| `NEXT_PUBLIC_SITE_URL` | Optional. The public address used in share links. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Optional. Only needed for referrals; leave them empty. |

A free Demo key runs most of the game. A few screens use Pro-only endpoints (top gainers and losers, new coins, the on-chain pool filter). Without a Pro key, those show "not available" instead of made-up numbers.

Other commands:

| Command | What it does |
|---|---|
| `npm test` | Game engine, rewards, unlocks and content tests |
| `npm run content:check` | Checks the mission content in `content/campaign/` |
| `npm run typecheck` | TypeScript |
| `npm run build` | Production build |
| `npm run cg:check` | Tests the connection to CoinGecko (never prints the key) |
| `npm run cf:build && npm run cf:deploy` | Builds and deploys to Cloudflare Workers (how soltopia.live runs) |

## How the CoinGecko API is used

All calls go through the game's own server routes (`src/app/api/*`), which add the key and cache the answers. The key never reaches the player's browser. If data is missing, the game says "not available". It never makes a number up.

| Endpoint | Where it shows up in the game |
|---|---|
| `/coins/markets` | Lesson and arena questions (price, market cap, rank, 24h change), the Big Screen "Top" tab |
| `/coins/{id}`, `/coins/{id}/market_chart`, `/coins/{id}/ohlc` | Candle charts in chart-reading lessons, coin info cards |
| `/global` | Questions on total market cap and Bitcoin dominance |
| `/search/trending`, `/search` | The "Trending" tab, coin search |
| `/coins/top_gainers_losers` | The "Gainers" tab and gainers/losers questions |
| `/coins/list/new` | The "New" tab |
| `/coins/categories` | Sector questions (which category moved most) |
| `/exchanges` | Exchange volume questions |
| `/onchain/networks/solana/trending_pools` | Solana world questions, the Solana tokens tab |
| `/onchain/pools/megafilter` | Most traded Solana pools |
| `/onchain/networks/{net}/tokens/{address}` (+ `/info`, `/pools`) | The pasted contract address lookup and full check on the Big Screen |
| `/onchain/networks/{net}/pools/{pool}/ohlcv/{tf}` | Candle charts for Solana tokens |

The code lives in `src/lib/coingecko/` (client and config), `src/lib/market/` (turning live data into questions) and `src/app/api/` (server routes).

## How Solana is used

- **World 6, "Solana on-chain":** a full world of missions on Solana. Its questions use live Solana data from CoinGecko's on-chain API: trending pools, liquidity, volume and pool candles.
- **Arnold's Big Screen:** Solana tokens get their own tabs, and players can paste a Solana token address to check it before they trust it. The check shows liquidity, holders, top-10 holder share and risk flags. That is the habit the game teaches: look before you ape.
- **Mint and freeze checks:** the full check reads a Solana token's mint authority and freeze authority, plus honeypot and GeckoTerminal score where CoinGecko has them.
- **The story:** the villains are inspired by real crypto rug pulls and hacks (no real people are drawn). Each fight teaches the warning sign behind that scam.
- The look is Solana's own palette (purple, mint).

## Project layout

| Path | What |
|---|---|
| `src/app/play/` | The game (Next.js App Router) |
| `src/app/api/` | Server routes that call CoinGecko |
| `src/lib/coingecko/` | CoinGecko client, key handling, caching |
| `src/lib/market/` | Live-data question makers |
| `content/campaign/` | Worlds and missions as JSON |
| `src/content/` | Story, characters, mentors, villains |
| `tests/` | `node --test` tests |
| `android/`, `ios/` | Capacitor mobile app shells |

## Safety

- No API keys are in this repo. Secrets live in `.env.local`, which git ignores, and in Cloudflare secrets for the live site.
- No real money, no wallet connection needed, no trading, no advice.

Market data by [CoinGecko](https://www.coingecko.com).
