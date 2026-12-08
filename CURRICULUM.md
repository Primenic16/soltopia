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

## The path (8 sections)

| # | Section | Units (4–5 lessons each, then a Chart Challenge) | Real CoinGecko data |
|---|---|---|---|
| 1 | **Crypto basics** | What is money · Bitcoin · Blockchain · Coins vs tokens · Price, market cap, supply, volume | `/coins/markets` live numbers |
| 2 | **Stay safe** | Wallets · Seed phrase · Exchange vs your own wallet · Spot a scam | Solana token info (fake vs real token) |
| 3 | **Read a chart** | Line vs candle · Candle parts (open/high/low/close) · Timeframes · Volume · Uptrend / downtrend / sideways | OHLC + volume |
| 4 | **Draw lines** | Support · Resistance · Trendlines · Channels · Breakout vs fakeout | OHLC (past charts) |
| 5 | **Patterns** | Doji, hammer, engulfing · Double top / bottom · Head & shoulders · Triangles · Flags | OHLC (hand-picked past moments) |
| 6 | **Indicators** | Moving averages (SMA/EMA) · Bollinger Bands · RSI · MACD · Fibonacci | OHLC → we compute the indicator |
| 7 | **Onchain (Solana)** | DEX pools · Liquidity · Holders · Rug signs · Trending pools | GeckoTerminal onchain endpoints |
| 8 | **Analyst** | Compare two coins · Categories & sectors · Dominance · Risk & position size · Trading journal | Markets, categories, global data |

MVP for Dec 15 = Sections 1, 3, 4 + one Bollinger lesson from 6 (it looks great on screen).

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
