# Soltopia — Learning flow (curriculum)

Written 2026-12-08. Goes with `STRUCTURE.md` (this replaces its section 3).

## How the best teachers order things

I compared Coin Bureau's beginner videos, Babypips "School of Pipsology" (the best-known free trading school, sorted like school grades, Preschool → upward), Binance Academy and paid TA courses. They all follow the same order:

1. **Why first.** What money is, what Bitcoin solves. Coin Bureau always starts with the "why" before any chart.
2. **Safety early.** Wallets, seed phrase, scams, *before* trading. Coin Bureau hammers this.
3. **Read before you draw.** Candles, timeframes, volume, trend.
4. **Lines.** Support → resistance → trendlines → channels → breakouts.
5. **Patterns.** Candle patterns, then chart patterns.
6. **Indicators last.** Moving average first, because Bollinger Bands and MACD are built from it. Then RSI, MACD, Bollinger, Fibonacci.
7. **Risk and habits at the end.** Position size, stop levels, journaling. Babypips puts this in its later grades.

Rule they share: **one idea per lesson, then use it right away on a real chart.**

## The path (5 lands, one teacher each)

| # | Land | Teacher | Units (4 lessons each, then a Chart Challenge) | Real CoinGecko data |
|---|---|---|---|---|
| 1 | **Money basics** | Pennie (human market auntie, f, early 40s) | What is money and price · Bitcoin · Blockchain · Coins vs tokens · Market cap, supply, volume · Categories | `/coins/markets`, `/coins/categories`, `/global` |
| 2 | **Stay safe** | Shelly (human, f, early 30s) | Wallets · Seed phrase · Exchange vs your own wallet · Spot a scam · Solana pools and liquidity · Holders · *Rug or Legit* | Solana token info, new pools, pool OHLCV |
| 3 | **Read charts** | Professor Mochi (cat, m, ~40) | Candles · Timeframes · Volume · Trends · Support · Resistance · Trendlines · Breakouts · Candle patterns · Chart patterns | OHLC + volume, past charts |
| 4 | **Pro tools** | Zuzu (human, f, 25, the star) | Moving averages · Bollinger Bands · RSI · MACD · Fibonacci · Risk and stops · Journal · *Replay your trades* · *Live Rounds* | OHLC → we compute indicators, live prices |
| 5 | **AI agents** | Pip (robot) | What an AI agent is · How agents read live market data · Let an agent watch a chart · Set limits and alerts · Never give an agent your keys · Spot fake "AI trading bots" | Live CoinGecko data the agent reads (same endpoints, shown step by step) |

**Hero:** Sollie the dodo (m), with you everywhere. **Rival:** Bandit the raccoon (m, 19), races you on the weekly leaderboard.

MVP for Dec 15 = Land 1 + Land 3 (support and resistance units) + one Bollinger lesson from Land 4 + Rug or Legit from Land 2.

## Inside one lesson (3–5 min)

```
1. LEARN    3–5 swipe cards. Sollie (or the section's teacher) explains. Each card has a live, animated real chart.
2. PRACTICE 6–8 quick questions, mixed:
             • MCQ ("Which candle closed higher?")
             • Fill the blank ("A green candle means close is ___ than open")
             • Match pairs (term ↔ picture)
             • True / False
             • Tap the chart ("Tap the highest wick")
             • Type the number ("Market cap = price × ___")
3. CHART TASK  One real-chart action: draw a line, place a band, tap the breakout.
4. REWARD   XP, streak flame, mascot dance, confetti.
```
Wrong answers come back at the end of the lesson (Duolingo style) and in later review.

**End of each unit = Chart Challenge:** a real past chart, coin name and date hidden. Draw, get 1–3 stars, then see the "pro" lines. Passing unlocks the next unit and climbs the leaderboard.

## Rewards as you go

| When | You get |
|---|---|
| Every lesson | XP, streak |
| Every unit | **Gift chest**: gems, mascot outfit, chart theme, line colour, streak freeze |
| Every section | **Badge**, minted to your Solana wallet (compressed NFT) |
| 3 stars on all challenges in a section | Gold badge version |
| Weekly league | Move up: Paper Hands → Holder → Trader → Analyst → Whale |
| Streak milestones (7, 30, 100 days) | Special Sollie outfits |

Gifts are cosmetic only, never crypto or money. That keeps us clear of gambling and "returns" talk in the rules.

## Look and feel

See STRUCTURE.md section 14 for our own identity and theme options. Bright, round, playful: a happy sound on every right answer, a bounce on every tap. Sollie cheers, and drops his sunglasses in shock on a wrong answer.
