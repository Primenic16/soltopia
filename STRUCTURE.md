# Soltopia: structure (v2)

**One line:** learn to read crypto markets in 5-minute lessons, then prove it on a **real chart** from CoinGecko.
Mobile and desktop. Built for the Long Tail Hackathon (submit by Dec 15).

**Name (locked 2026-12-08): Soltopia.** Sol + utopia (in Thomas More's book, Utopia is an island). Mascot: **Sollie the dodo**, Mauritius' national bird, with purple sunglasses.
Note: a separate Solana game also uses the name (playsoltopia.com, Polytopia tournaments, @buysoltopia), and a solar company owns soltopia.com. The author chose to keep the name anyway. Always show our logo + Sollie so we are not confused with them.

---

## 1. How Duolingo teaches (what we take from it)

**The shape of a course**
- Course → **Sections** → **Units** → **Lessons**. Finishing a section unlocks the next.
- Since 2022 it's one **path**: one clear "next step" at all times. Duolingo says learners on the path scored better than on the old tree.
- Each unit has **one goal** ("order food"). We do the same ("spot support").

**How a lesson works**
- 3 to 5 minutes, about 10 to 15 small exercises.
- **Learn by doing:** almost no theory up front. You guess, get feedback, learn. Short tips are optional.
- Lessons **mix old and new** material on purpose (spaced repetition).

**Personalisation**
- A model called **Birdbrain** picks how hard each exercise is for you.
- **Half-life regression** estimates when you'll forget something and brings it back just before.
- Your next lesson includes what you got wrong last time.

**The 5 principles** (Duolingo Method): learn by doing, personalised, focus on what matters, stay motivated, delight.

**Motivation (what actually worked for them)**
- **Streaks** (plus a streak freeze), **XP**, **weekly leagues** (top players move up, bottom players move down), achievements.
- A mascot with personality, and reminders.
- Their own product lead says copying random game features did *not* work. Only mechanics tied to the daily habit did.

Sources: [Duolingo teaching method](https://blog.duolingo.com/duolingo-teaching-method) · [How Duolingo teaches](https://blog.duolingo.com/how-duolingo-teaches/) · [New path design](https://blog.duolingo.com/new-duolingo-home-screen-design) · [Half-life regression](https://blog.duolingo.com/how-we-learn-how-you-learn) · [Settles & Meeder 2016](https://preview.aclanthology.org/fix_video/P16-1174.pdf) · [IEEE: Birdbrain](https://spectrum.ieee.org/duolingo) · [Lenny's Newsletter: Duolingo growth](https://lennysnewsletter.com/p/how-duolingo-reignited-user-growth)

---

## 2. Is it a CoinGecko app? Branding

**No. It's your app, with your own name, logo and mascot.**

| Do | Don't |
|---|---|
| Your own name, logo, mascot, colours | Use the CoinGecko logo as your logo |
| Show **"Data powered by CoinGecko"**, linked to coingecko.com (required, even on the free API) | Say "partnered with CoinGecko" or suggest they endorse you |
| Use only CoinGecko's official logo files, next to that text, unchanged | Recolour, stretch or redraw their logo |
| Tag @coingecko_api in your posts | Make CoinGecko the biggest brand on your screens |
| Pitch it as "like Duolingo, for crypto" | Copy Duolingo's owl, green colour, name or screens |

Where the attribution goes: a small footer on the chart screens and the About page.

Sources: [CoinGecko attribution guide](https://brand.coingecko.com/resources/attribution-guide) · [CoinGecko branding](https://COingecko.com/en/branding) · [API terms](https://Coingecko.com/en/api_terms)

---

## 3. The course

Moved to **`CURRICULUM.md`**: 4 lands in the order Coin Bureau / Babypips teach (basics → safety → read charts → pro tools).

**Rule for every lesson:** only about what *already happened*. Never "buy", "sell" or "it will go up".

---

## 4. Lesson exercise types

| Type | Example |
|---|---|
| Multiple choice | "This candle is green. What happened?" |
| Tap the chart | "Tap the candle with the biggest volume." |
| Match pairs | Term ↔ meaning (liquidity ↔ money in the pool) |
| True / false | "3 wallets hold 88%. Is that healthy?" |
| Type the number | "Price × supply = ? (market cap)" |
| **Draw a line** | Draw support / resistance / a trendline |
| **Chart Replay** | A real *past* chart with the end hidden. Mark your plan (entry, stop), then the real ending is revealed and scored. Paper only, no money. |

---

## 5. The Chart Challenge (your idea)

After each lesson, the user gets a **real chart** from CoinGecko and a task.

1. **Task:** "Draw the support line" (or resistance, a trendline, or mark the breakout).
2. **Draw:** drag a line on the chart. Works with a finger on mobile and a mouse on desktop.
3. **Grade:**
   - The app finds the real levels itself: swing highs and lows in the candles, grouped where price touched several times.
   - Your line is compared to them: within about 1.5% of a real level and touching at least 2 swings = pass.
   - Trendline: compared by angle and position against a line fitted to the swing lows or highs.
   - Score: ⭐ to ⭐⭐⭐.
4. **Reveal:** the app draws the "pro" lines over yours, with a one-line explanation.
5. **Pass:** next lesson unlocks, plus XP, plus a climb on the leaderboard. **Fail:** lose a heart, try another chart.

Charts rotate (SOL, BTC, ETH and others, different weeks), so nobody memorises them.

---

## 6. Game loop

- **XP:** 10 per lesson, +5 per Chart Challenge star, +bonus for a perfect run.
- **Streak:** at least 1 lesson a day. Streak freeze earned with XP.
- **Hearts:** 5. Lose one per mistake. Refill by practising old lessons or by waiting.
- **Weekly leagues:** groups of 30. Top 7 go up, bottom 5 go down. Leagues: Paper Hands → Holder → Trader → Analyst → Whale.
- **Daily Chart:** the same real chart for everyone each day. A global leaderboard for that day.
- **Review:** wrong answers come back later (a simple spaced-repetition version of half-life regression).
- **Mascot Sollie:** reacts to answers, nags you about your streak, celebrates level-ups.

---

## 7. Screens (mobile + desktop)

| Screen | Mobile | Desktop |
|---|---|---|
| Onboarding (goal + level test) | Full screen | Centred card |
| **Path (home)** | Path + bottom tabs | Path in the middle, left menu, right panel (streak, league, daily chart) |
| Lesson player | Full screen, big buttons | Centred, keyboard shortcuts |
| **Chart Challenge** | Chart fills the screen, touch drawing | Large chart, mouse drawing |
| Result | Stars, XP, Sollie animation | Same |
| Leagues / leaderboard | Tab | Right panel + page |
| Profile | Streak, badges, wallet | Same |
| Practice / review | Tab | Menu |

Tabs: **Learn · Daily Chart · Leagues · Profile**.

---

## 8. Where CoinGecko data comes in

| Feature | CoinGecko endpoint |
|---|---|
| Chart Challenges, candle lessons | `/coins/{id}/ohlc`, `/coins/{id}/market_chart` |
| Basics (price, market cap) | `/coins/markets` |
| Categories lesson | `/coins/categories` |
| Pools & liquidity, Solana | `/onchain/networks/solana/pools/{address}` + pool OHLCV |
| Holders, rug lessons, security | `/onchain/networks/solana/tokens/{address}/info` |
| Analyst section | `/onchain/networks/solana/trending_pools` |

**API check (2026-12-08): the plan works, with 4 fixes.**

1. **Chart bank, not live calls.** A daily server job pulls charts and saves them in our database. Lessons read from there. Everyone gets the same chart, the leaderboard stays fair, and we never hit rate limits.
2. **Right candle size.** Without a paid key, `/ohlc` gives 4-day candles for anything longer than 30 days, which is too blurry for drawing lines. The hackathon Analyst key unlocks `interval=daily` and `/ohlc/range`, so we get real daily candles.
3. **We compute the indicators.** CoinGecko gives prices, not Bollinger or RSI. We calculate them from the candles (easy maths). Volume comes from `/market_chart`, because `/ohlc` has none.
4. **Hide the coin and date** in Chart Challenges, so nobody can look up the answer.

**Important:** the API key stays on our server, never in the app (the hackathon disqualifies leaked keys). The server fetches and caches charts, so lessons load fast and we stay under rate limits. The free keyless API is too slow (about 5 calls per minute), so we use the hackathon Analyst plan key.

---

## 9. Where Solana comes in

- **Sign in with a Solana wallet** (Phantom, Solflare; mobile wallets too).
- **Badges onchain:** finishing a unit mints a badge to your wallet (cheap compressed NFTs).
- **League results onchain:** each week's final table is saved onchain, so rankings can't be faked.
- Later: a small USDC reward for the top of the weekly league, funded by sponsors. Not needed for the hackathon.

---

## 10. Tech (one codebase for mobile + desktop)

- **Next.js web app** that installs on the phone (PWA): works on mobile and desktop from day 1. Native apps can come later.
- **Charts:** TradingView Lightweight Charts (free, open source) plus our own drawing layer for the lines.
- **Server:** Next.js API routes call CoinGecko with the key, and cache the results.
- **Database:** Supabase for users, XP, streaks and leagues.
- **Solana:** Wallet Adapter for sign-in, plus badge minting.

---

## 11. Plan to Dec 15 (updated 2026-12-08: all live features in)

| Day | Build | Post |
|---|---|---|
| Dec 8 | Structure · register · API key · GitHub repo | **Post 1:** idea + first API call |
| Dec 9 | App shell, candle-chart map, lesson player, Sections 1 + 3 content | |
| Dec 10 | Chart Challenge (draw + grade) + endless challenge generator | |
| Dec 11 | Live Rounds + daily market lesson + live-number quizzes | **Post 2:** chart challenge demo |
| Dec 12 | Rug or Legit (new Solana pools, 24 h reveal) | |
| Dec 13 | Wallet sign-in + Replay your trades | |
| Dec 14 | League, badges on Solana, mascot, polish, demo video | |
| Dec 15 | Submit | **Post 3:** launch + one lesson learned |

**MVP = Land 1 + Land 3 + bits of Lands 2 and 4 (see CURRICULUM.md) + Chart Challenge + all 6 live features (section 15) + league + wallet + badges.** Other units shown as "coming soon". If time runs short, cut in this order: badges on-chain → endless generator → live-number quizzes. Never cut Replay or Rug or Legit: they are the wow.

---

## 12. Decisions (status 2026-12-08)
- Name: **Soltopia** (locked)
- Cast (locked): **Sollie** the dodo (hero) + 5 teachers (Pennie, Shelly, Mochi, Zuzu, Pip the robot) + rival **Bandit** the raccoon (confirmed 2026-12-08). 3 women, 3 men, 1 robot, ages 19–45, mixed humans and animals, one cartoon sticker style (switched from felt on 2026-12-08; reference `art/sollie_main.webp`). Zuzu is the glamorous star. Brief in `CHARACTERS_CHATGPT.md`.
- Course: 5 lands (Money basics, Stay safe, Read charts, Pro tools, AI agents); see `CURRICULUM.md`
- Theme: Solana purple + mint, playful and light (locked, section 14)
- Open: GitHub repo private or public

---

## 13. Live Rounds (paper trading on live charts) — added 2026-12-08

Unlocks after the support/resistance units of Land 3 (Read charts). Practice money only, never real funds.

1. Pick a coin from a short list (SOL, BTC, ETH, JUP...). Live chart from CoinGecko.
2. Draw your lines, then go long or short with practice coins.
3. **You must set a stop and a target.** No stop, no trade. This teaches risk first.
4. Pick a window: 1 hour, 4 hours or 24 hours.
5. When the window ends, the server checks the real CoinGecko price and scores you.

**Scoring = good process + result**, so luck alone doesn't win:

| You did | Points |
|---|---|
| Set a stop and a target | +10 |
| Target is at least 1.5× the stop distance | +10 |
| Entry near a line you drew | +10 |
| Round closed positive | +30 |
| Round closed negative but stop respected | +5 |

Points go into the weekly league with lesson XP. Weekly results are saved on Solana.

**Rules we keep:** no real money, no "you would have made $X", no tips on what to trade. Entry price is taken by the server at the moment you submit, so nobody can cheat. Live prices come from one shared server call per coin per minute, so all players share it and we stay under rate limits.

---

## 14. Our own identity (not a Duolingo copy)

| Duolingo has | We have instead |
|---|---|
| Green owl | **Sollie the dodo** (hero, national bird of Mauritius) + 5 teachers (one per land) + a rival, humans and animals (see `CHARACTERS_CHATGPT.md`) |
| Winding path of circles | **The map is a rising candlestick chart.** Each candle is a lesson; you climb the chart. |
| Streak fire icon | Streak shown as how high Sollie has climbed |
| Hearts | **Shields** (stop-losses): lose one on a wrong answer |
| Gems | **Sparks** |
| Treasure chests | **Airdrops**: a gift box drops from the sky after each unit |
| Diamond / Ruby leagues | Paper Hands → Holder → Trader → Analyst → Whale |
| Green / yellow / blue | Our own palette (pick A, B or C below) |

**Theme (chosen 2026-12-08): Solana colours, playful.** Light, bright, candy-like, never dark neon.
- Solana purple `#9945FF`: buttons, Sollie's sunglasses frames
- Solana mint `#14F195`: right answers, up candles
- Sky blue `#00C2FF`: sea, links, XP
- Lavender cream `#F7F2FF`: background
- Coral pink `#FF6B8B`: wrong answers, down candles
- Sun yellow `#FFC94D`: streak, stars, gifts
Colours only: no Solana logo, no wording that suggests a partnership with Solana.

---

## 15. Live CoinGecko features (the app runs on live data)

| # | Feature | What the player does | CoinGecko data |
|---|---|---|---|
| 1 | **Daily market lesson** | Each day one lesson is built from what moved today: "SOL broke resistance, find it." | `/search/trending`, `/coins/top_gainers_losers`, `/coins/{id}/ohlc` |
| 2 | **Endless chart challenges** | Never the same challenge twice. A server job scans past charts for real support/resistance, breakouts and patterns, and saves them as challenges. | `/coins/{id}/ohlc/range`, `/coins/{id}/market_chart/range` |
| 3 | **Rug or Legit?** | See a brand-new Solana token: liquidity, holders, security checks. Guess. 24 h later the real outcome is revealed. | `/onchain/networks/solana/new_pools`, `/onchain/networks/solana/tokens/{address}/info`, pool OHLCV |
| 4 | **Replay your trades** | Connect wallet. We read your past Solana swaps and put them on the real chart, then grade each entry against the support/resistance you learned. Your own report card. | Swaps from Solana RPC; charts from `/onchain/networks/solana/pools/{pool}/ohlcv/{timeframe}` and `/coins/{id}/market_chart/range` |
| 5 | **Live Rounds** | Paper trade a live chart (section 13). | `/simple/price`, `/coins/{id}/ohlc` |
| 6 | **Live-number quizzes** | Questions use today's real numbers: "Which has the bigger market cap right now?" | `/coins/markets`, `/coins/categories`, `/global` |

**How it stays fast and inside limits:** server jobs fetch on a schedule (prices every minute, trending/new pools every 15 min, challenges nightly) and save to our database. Players read our database, not CoinGecko directly. The key never leaves the server.

**Replay rule:** it grades the *chart reading* (was the entry near a line, was there a stop), never says "you should have bought/sold". It is read-only: we never ask to sign a transaction.

---

## 16. Does this exist already? (checked 2026-12-08)

Yes, the general idea does. From app-store pages (claims not verified):
- **The Trader Code**: pitched as Duolingo-style lessons for traders (XP, streaks, hearts).
- **Trading Game: Stock Simulator**: support/resistance lessons, one-tap lines, pattern quiz, leaderboard.
- **CryptoZ**: crypto lessons + demo trading, badges, XP, streaks.
- **Tradara**: crypto paper trading on live prices.

**What none of them showed:** built on Solana, lessons made from live CoinGecko data each day, Rug or Legit on brand-new Solana pools, Replay of your own wallet's trades, league results onchain.

**So the pitch is not "Duolingo for crypto".** It is: *the trading school that runs on live market data and your own Solana wallet.* Lead every demo with Replay and Rug or Legit.

---

## 17. The island world (map of Soltopia)

Soltopia is a tropical island inspired by Mauritius. Each land is a place on it, and Sollie climbs from the beach to the mountain top.

| Land | Place on the island | Teacher |
|---|---|---|
| 1. Money basics | **The Bazaar**: a busy island market with tropical fruit stalls | Pennie |
| 2. Stay safe | **Lifeguard Beach**: lagoon, lifeguard tower, warning flags | Shelly |
| 3. Read charts | **The Lighthouse**: an observatory where you read the "waves" of price | Mochi |
| 4. Pro tools | **Rainbow Dunes**: coloured sand hills (like Chamarel's seven-coloured earth), art and music | Zuzu |
| 5. AI agents | **The Crater Lab**: a high-tech lab inside an old volcano crater | Pip |

The league lives at **The Harbour**, where Bandit hangs out. Gift drops arrive by seaplane. Weather follows the market: sunny on green days, light rain on red days.

Rules: no nudity, ever. Island clothes stay stylish and tasteful.

## 18. Cast v3 (locked 2026-12-08)

10 characters, one cartoon sticker style (`art/cast_lineup.png`):
- **3 women:** Pennie (Money basics, now human), Shelly (Stay safe), Zuzu (Pro tools).
- **3 men (live-event hosts):** Ravi, seaplane pilot (Daily market weather + gift drops); Teo, surfer (Live Rounds); Bruno, fisherman (Replay your trades).
- **3 animals:** Sollie (hero), Mochi (Read charts), Bandit (rival).
- **1 robot:** Pip (AI agents).
Old hamster Pennie kept in `art/archive/`.

## 19. Art files (2026-12-08)
- `art/<name>.png`: full-body art on white. `art/cutout/`: transparent PNG. `art/svg/`: SVG (vtracer).
- `art/reactions/<name>.png`: 6 game reactions per character (correct, wrong, hint, levelup, shocked, missyou). Transparent singles in `art/reactions/cutout/`, SVG in `art/svg/reactions/`.
- Changes: Shelly is now Sino-Mauritian (hime cut); Zuzu redesigned 2026-12-08 as the "island skater" (locs with gold cuffs, backwards mint cap, sun-and-wave tee, mint jacket at the waist, purple shorts, paint-splatter skateboard); Ravi v2; Pennie basket fixed.

## 20. Why each character fits their topic
- **Pennie (Money basics):** a market stall is where price, supply and demand happen every day.
- **Shelly (Stay safe):** a lifeguard spots danger before you're in it, like scams, fake tokens and rug pulls.
- **Mochi (Read charts):** the patient professor for the most "school" topic: candles, trends, support and resistance.
- **Zuzu (Pro tools):** an artist who paints lines and bands, which is literally what indicators are: Bollinger Bands, moving averages, RSI.
- **Pip (AI agents):** a robot teaching robots: how AI agents read data and trade, and their limits.
- **Ravi (Daily market weather + gifts):** a pilot reads the weather every morning; the market has weather too.
- **Teo (Live Rounds):** surfing is timing waves with a plan to bail; trading live charts is the same with a stop-loss.
- **Bruno (Replay your trades):** fishermen retell every catch and every miss; replaying past trades is how you learn.
- **Bandit (rival):** a collector who grabs shiny things fast; he shows FOMO, and the player beats him with patience.
- **Sollie (hero):** the dodo didn't adapt and vanished; ours learns and adapts, like the player.
