# Soltopia curriculum v2: start from zero

Set by the project owner on 2026-12-09 and **approved by the project owner on 2026-12-09** ("perfect curriculum"). It replaces the World 1 plan in the master brief: Soltopia no longer opens on supply and demand. A complete beginner starts with "What is money?" and "What is crypto?", the way Binance Academy, Coinbase Learn and Coin Bureau do. Players who already know a world can pass its **skip test** and move on.

**Who writes what.** This file fixes the order, the titles and each mission's learning goal. ChatGPT writes the cards, questions, explanations and Sollie/Arnold lines in the content format ([CONTENT_FORMAT.md](CONTENT_FORMAT.md)). The project owner approves.

## What the big beginner courses do (researched 2026-12-09)

| Source | How they start | What comes next |
|---|---|---|
| **Binance Academy, Beginner Track** (6 courses, about 2 hours, quiz after each video) | Blockchain fundamentals, then crypto fundamentals, then decentralisation | Wallets and security, then trading in the Intermediate Track |
| **Coinbase Learn, Crypto basics** | What cryptocurrency is, what a blockchain is, Bitcoin vs Ethereum | Wallets and seed phrases, stablecoins, fees, then trading terms (spot, DCA) |
| **Coin Bureau, Beginner's Guide** | Learn how transactions and wallets work *before* buying anything | Fees, wallet security, scams, beginner mistakes, then trading basics |

Shared pattern, and ours: **concepts → safety → markets → charts → risk → ecosystem**. Nobody starts with charts. Everybody puts wallets, keys and scams before buying or trading.

## The six worlds

Ten story missions plus one mastery challenge per world, 60 + 6. Every mission keeps **Learn → Practise → Conquer**. Conquer always uses real CoinGecko data, so each mission below lists a real-data idea that a CoinGecko endpoint can supply.

### World 1: Crypto Basics, "What is all this?" (complete beginner)

| # | Mission | The player can... | Real-data Conquer idea |
|---|---|---|---|
| 1 | What is money? | say what money does (swap, save, measure) and who issues it today | Compare BTC's price in USD and EUR (`/simple/price`) |
| 2 | What is cryptocurrency? | explain crypto as digital money that runs without a bank | Find the biggest crypto by market cap (`/coins/markets`) |
| 3 | What is a blockchain? | describe a shared record book, blocks in a chain | Read Bitcoin's and Solana's block times/genesis (`/coins/{id}`) |
| 4 | Who runs it? Decentralisation | explain nodes and validators vs one company | (concept) Count how many coins in the top 10 are stablecoins (`/coins/markets`) |
| 5 | Bitcoin, the first one | explain why Bitcoin exists and its fixed supply | Read BTC circulating vs max supply (`/coins/bitcoin`) |
| 6 | Ethereum and smart contracts | explain programs that run on a blockchain | Compare ETH and BTC market cap (`/coins/markets`) |
| 7 | Solana, Soltopia's home | explain fast, cheap transactions | SOL price and 24h change (`/coins/markets`) |
| 8 | Coins, tokens and stablecoins | tell a coin from a token; explain a $1 stablecoin | Check how close USDC is to $1 today (`/simple/price`) |
| 9 | Price, supply and market cap | compute market cap = price × supply; why price alone misleads | Rank coins by market cap vs by price (`/coins/markets`) |
| 10 | Crypto myths | spot "guaranteed profit" and "crypto is anonymous" myths | Biggest 24h movers show how volatile it is (`/coins/markets`) |
| ★ | Mastery: Crypto Basics | mix of all ten | real data from the missions above |

### World 2: Wallets and Safety, "Keep it yours" (beginner)

| # | Mission | The player can... | Real-data Conquer idea |
|---|---|---|---|
| 1 | What is a wallet? | explain that a wallet holds keys, not coins | SOL price: what 1 SOL in a wallet is worth now |
| 2 | Address vs private key | know which one is safe to share | (concept) real SOL value of a sample balance |
| 3 | The seed phrase | never share it, store it offline | (concept) value at risk if a seed leaks, from real prices |
| 4 | Custodial vs self-custody | explain "not your keys, not your coins" | Exchange trust scores (`/exchanges`) |
| 5 | Sending crypto | read an address, a network, a confirmation | Compare SOL and ETH prices: what a fixed transfer is worth |
| 6 | Network fees | explain fees and why Solana's are small | Real fee examples need a fee source; otherwise SOL price to price a 0.000005 SOL fee |
| 7 | Exchanges: CEX and DEX | explain both and their trade-offs | Top exchanges by 24h volume (`/exchanges`) |
| 8 | Scams 101 | spot phishing, fake support, giveaways | (concept) "Trending" coins are not advice (`/search/trending`) |
| 9 | Too good to be true | spot rug pulls and pump schemes | A coin's 24h volume vs market cap, a warning sign |
| 10 | Your safety checklist | apply the full checklist | Mix |
| ★ | Mastery: Wallets and Safety | | |

### World 3: Market Fundamentals, "Why prices move" (beginner to improver)

Missions 1–3 already exist ([`content/campaign/worlds/market-fundamentals`](../content/campaign/worlds/market-fundamentals)).

| # | Mission | The player can... |
|---|---|---|
| 1 | Supply, demand and price ✅ built | explain why prices move |
| 2 | Understanding candlesticks ✅ built | read open, high, low, close |
| 3 | Identifying market trends ✅ built | call up, down or sideways |
| 4 | Volume | tell strong moves from weak ones |
| 5 | Volatility | measure how jumpy a coin is |
| 6 | Timeframes | read the same coin on 4 h and daily candles |
| 7 | Market cap in action | compare large and small caps |
| 8 | Liquidity | explain why thin markets jump |
| 9 | The whole market | read total market cap and BTC dominance (`/global`) |
| 10 | Reading a coin page | put it all together on one real coin |
| ★ | Mastery: Market Fundamentals ✅ built | |

### World 4: Reading Charts (improver)

Support and resistance · breakouts and fakeouts · higher highs/lower lows in depth · moving averages · comparing two coins · percent change maths · candle patterns that matter (doji, engulfing) · range days · reading a news spike · chart checklist. Mastery.

### World 5: Risk and Strategy (improver to advanced)

Risk vs reward · position size · never more than you can lose · diversification · dollar-cost averaging · stop levels as a concept · fear and greed (FOMO, panic) · paper trading and journaling · why most traders lose · building your own rules. Mastery. **Never advice, never predictions**: every mission teaches a method, not a buy or sell.

### World 6: Solana and On-chain (advanced)

SOL and staking · DeFi basics · DEXs and liquidity pools · tokens on Solana · memecoins and their risks · NFTs · airdrops (and airdrop scams) · reading on-chain activity · stablecoins in DeFi · the Solana ecosystem map. Mastery.

Worlds 4–6 keep the one-line topics until ChatGPT writes their tables. Their order inside each world can change; the world order can't.

## Skip tests (placement)

- **Every live world has a skip test.** It's the world's mastery challenge played in test mode: no retries, nothing repeats, and the player must get **80% right on the first try** and pass the real-data Conquer step.
- **Pass:** the world counts as complete and the next world opens. The skipped missions stay open to play any time; they pay their normal first-clear XP if played later. The skip test itself pays the mastery rewards once.
- **Fail:** nothing is lost. The player keeps learning from where they are and can retake the test once a day.
- **Where it's offered:** on each open world's screen ("Already know this? Take the skip test"), and on the map right after onboarding for players who said they already know the basics or can read a chart.
- A player can't skip a world they haven't reached; they skip worlds in order.

## Build status (2026-12-09)

- **All 6 worlds are drafted: 61 story missions + 6 masteries (67), drafted by Claude at the project owner's request ("draft all"), waiting for the owner's approval of the wording.** ChatGPT may rewrite the wording and add Sollie's and each mentor's voice; the learning goals stay.
- Every story mission: 4 cards, 4 practice questions, 1 real-data step. Every mastery: 1 card, 5 questions, 2 real-data steps.
- World 3 gained mission 11, "Buying, selling and profit", for its mentor Ellie (boutique owner).
- Topics carried over from the old plan: indicators (RSI, Bollinger Bands, MACD) in World 4; "Rug or Legit" checks in World 2 mission 9; AI agents in World 6 mission 9.
- 11 real-data challenge types, all from CoinGecko (see CONTENT_FORMAT.md). Answers come from the data; unclear data skips the question.
- Authored practice charts (42) are marked as illustrations; every candle was checked to be valid.
- Players who already had Market Fundamentals progress keep access to it.
- Skip tests work for every world.
