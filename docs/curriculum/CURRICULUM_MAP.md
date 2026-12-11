# Curriculum map

Done 2026-12-11 on branch `lessons-depth`. For each mission: the learning goal (from `docs/CURRICULUM_V2.md`), the 3–5 key concepts its cards must teach so every question, live ones included, is answerable, and what it builds on. **Rule: no concept is tested before it's taught.** Each world lists where the current content breaks that rule and the fix.

Mastery challenges test, they don't teach: one intro card, then questions drawn from the whole world. Each mastery should re-test every mission in its world, not only the first few (World 3's mastery only covers mf-01 to mf-03).

## Concepts that cross worlds (teach once, early)

| Concept | Tested first in | Teach in |
|---|---|---|
| Market cap (first look) | cb-02 live | cb-02 (full lesson stays in cb-09) |
| Fractions of a coin (0.01 BTC) | cb-02 live | cb-02 |
| 24h % change, "biggest move ignoring the sign" | cb-07 live, mf-01 live | cb-07, recap in mf-01 |
| Volume = money traded | cb-07 live | cb-07, deepened in mf-04 |
| Stablecoin peg, "within a cent" | cb-08 live | cb-08 |
| Ticker vs token address | ws-05/ws-08 live | ws-05-real-wallets and ws-08 |
| Peak / all-time high, % below peak | ws-09 live | ws-09 |
| Memecoin (one line) | ws-09 live | ws-09, full lesson so-05 |
| Support / resistance (words) | mf-10 live | one line in mf-10, full lesson rc-01 |
| How the game scores a trend (5% / 2%) | mf-03 live | mf-03 card, again in rc-03 |
| Category, rank, NFT | so-02 live | so-02 (or move the NFT question after so-06) |

## World 1: Crypto Basics
Arc: Start with what money is and the problem digital money has (copying). Show how crypto solves it: a shared record (blockchain) run by many computers (decentralisation). Then meet the three big networks, the kinds of crypto, how to measure size, and what's hype.

| # | Mission | Learning goal | Key concepts (3–5) | Builds on |
|---|---|---|---|---|
| 1 | cb-01-money | Say what money does and who runs it today | barter → money; three jobs (swap, save, measure); good money is hard to copy; central vs commercial banks; a card payment is a record change | — |
| 2 | cb-02-what-is-crypto | Explain crypto as digital money with no bank | network keeps the record; cryptography signs payments; the copy (double-spend) problem; buyers and sellers set the price; slices of a coin; first look at market cap | m1 (records, copying) |
| 3 | cb-03-blockchain | Describe a blockchain as a shared record book | copies that agree; blocks in order; hash fingerprint links blocks; changing the past breaks links; public records + block explorer | m2 (network record, double spend) |
| 4 | cb-04-decentralisation | Explain many computers instead of one company | centralised vs decentralised; nodes; validators (miners on Bitcoin); consensus; no off switch; no help desk | m3 (copies, blocks) |
| 5 | cb-05-bitcoin | Explain why Bitcoin exists and its fixed supply | 2009, Satoshi; mining; 21 million max; the halving; circulating vs max supply; satoshis | m3–m4 (blocks, miners) |
| 6 | cb-06-ethereum | Explain programs that run on a blockchain | smart contracts (vending machine); bugs run too; dapps; ETH; gas | m4 (validators), m5 (a coin per chain) |
| 7 | cb-07-solana | Explain what makes Solana fast and cheap | speed and block time; tiny fees; SOL and staking; programs/apps; reading a 24h change; volume | m5 (block time), m6 (contracts, fees) |
| 8 | cb-08-coins-tokens | Tell a coin from a token and explain a $1 stablecoin | coins = a chain's own money; tokens via smart contracts; stablecoins and reserves; uses; the peg; depeg risk | m6 (smart contracts), m7 (SOL) |
| 9 | cb-09-market-cap | Work out market cap and see why price alone misleads | price = one coin; circulating supply; max supply; market cap = price × supply; billions vs millions; cheap ≠ small | m2 (first look), m5 (supply) |
| 10 | cb-10-myths | Spot common myths before any real money | no guaranteed profit; survivorship; not anonymous; big drops happen; not only crime; afford to lose | m3 (public records), m9 (size) |
| ★ | cb-mastery | Show it all | mix of m1–m10 + supply and peg live checks | all above |

Order problems (current content):
- Market cap is ranked in the live steps of cb-02 and cb-06 but taught in cb-09. Fix: a first-look card in cb-02 (draft does this).
- Fractions of a coin (0.01 BTC) are tested in cb-02 but taught in cb-05 (satoshis). Fix: "buy a slice" card in cb-02.
- 24h change and volume are tested in cb-07 but taught in World 3. Fix: two cards in cb-07.
- No mission reordering needed.


## World 2: Wallets and Safety
Arc: The world starts with what a wallet is: keys, address and seed phrase. It moves to who holds the keys, then how to send safely, and ends with spotting scams, finishing with one checklist.

| # | Mission | Learning goal | Key concepts (3-5) | Builds on |
|---|---|---|---|---|
| 1 | ws-01-wallet | A wallet holds keys, not coins | coins recorded on the blockchain; wallet = holds keys that prove and move coins; hot = online app, cold/hardware = keys offline; backup restores; no backup = nobody can recover | W1 cb-03 (blockchain record), cb-04 c4 (no help desk) |
| 2 | ws-02-address-key | Know what is safe to share | public address = receive, safe to share; private key signs, never share; address made from key, not reversible; address shows balance/history to anyone | ws-01 (keys); W1 cb-03 c4 (public records) |
| 3 | ws-03-seed-phrase | Never share it, store it offline | seed phrase = 12/24 backup words that rebuild all keys; whoever has it controls everything; never type it anywhere, support never asks; paper/metal offline, no screenshot/cloud | ws-01 c4 (backup), ws-02 (keys) |
| 4 | ws-04-custody | "Not your keys, not your coins" | custodial = exchange holds keys, password login; self-custody = you hold keys and seed; trust risk: hack, bust, freeze; trade-off: easy reset vs full responsibility | ws-01 to ws-03 |
| 5 | ws-05-real-wallets | Tell Solana from EVM; get wallets from official sites | Solana address = no 0x (32-44 chars), EVM = starts 0x; EVM shared by Base/Arbitrum/Polygon, so one wallet address works on all; **a token has its own token address on each network (not your wallet address)**; known wallets (Phantom/Solflare, MetaMask/Rabby, Ledger/Trezor); official site, typed yourself | ws-01 c3 (hardware), W1 cb-06/cb-07 (Ethereum, Solana) |
| 6 | ws-05-sending | Check address, network and confirmation before sending | paste, then check first and last characters (malware swaps); network must match both sides; sends are final; small test first; block explorer shows the confirmed send; **send to a wallet address, never to a token's address** | ws-02 (address), ws-05-real-wallets (networks) |
| 7 | ws-06-fees | Explain fees and why Solana's are small | every transaction pays a fee (to validators, part burned); paid in the chain's coin: SOL, ETH; token sends need some SOL; busy network, fees rise; check the total incl. exchange withdrawal fee | W1 cb-04 (validators), cb-06 c4 (gas), cb-07 c2 (tiny fees) |
| 8 | ws-07-exchanges | CEX vs DEX trade-offs | CEX = company, ID check, holds your keys; DEX = blockchain program, swap from your wallet; trade-offs: support vs control, anyone can list on a DEX; volume = amount traded, not safety | ws-04 (custody), W1 cb-06 (smart contracts/dapps) |
| 9 | ws-08-scams | Spot phishing, fake support, fake giveaways | look-alike sites, use bookmarks; support never DMs first; send-first giveaways keep it; connecting is not signing, bad approvals drain; **ticker = short symbol, easy to copy; token address proves the token** | ws-03 c3, ws-05-real-wallets c6 |
| 10 | ws-09-too-good | Spot rug pulls and pump schemes | no guaranteed returns; rug pull: launch, buyers pile in, team pulls the money (**locked vs unlocked liquidity, one line**); pump and dump + volume spike; pressure = red flag; **peak/all-time high and "% below peak"** | ws-07 c4 (volume), W1 cb-10 (myths) |
| 11 | ws-10-checklist | Apply the full checklist | guard seed and key; check before send + keep SOL for fees; know who holds keys, small hot wallet + rest offline; slow down with offers | all above |
| ★ | ws-mastery | Show you can keep crypto safe | address vs key vs seed; support scams; custody; matching network; fees in SOL; copycat tokens; 0x vs Solana | all above |

Order problems:
- **Token (contract/mint) address** is tested in ws-05-sending (token-address: addr-different, addr-pick-network), ws-08 (ticker-check: tick-safe), ws-10 (token-address) and ws-mastery (ticker-check). It is first taught in W6 `so-04-tokens` (c2 "The mint address"). And `ws-05-real-wallets` c2 ("One address works across them") points the other way. Fix: teach "wallet address vs token address" in ws-05-real-wallets, and "check the token address, not the ticker" in ws-08.
- **Memecoins** are used in ws-09 (hype-check, focus meme-token) and first defined in W6 `so-05-memecoins` c1. Add a one-line definition in ws-09, or switch the focus.
- **Liquidity** is used in ws-09 c2/q2 ("unlocked liquidity") and in the ws-07 live explain. It is taught in W3 `mf-08-liquidity` (and pools in W6 `so-03`). Add one line in ws-09.
- **"Typed yourself"** (ws-05-real-wallets q4) is first taught in ws-08 c1. Minor: add to ws-05-real-wallets c6.
- **Peak / all-time high, 7-day % swings** (ws-09 live) are not taught in W1-W2. % change comes in W3 mf-11.
- Recommended reordering: none needed for the missions. Fix the cards above instead. Optionally renumber `ws-05-sending` to ws-06 (two missions share "05").
- Engineering: `exchange-check` ex-oldest shows no years, so it can't be answered in ws-04 or ws-07. Show the years, or drop it.
- Engineering: `token-address` addr-pick-network says "Send <token> to <the token's own address>". Reword it so it doesn't model sending to a token contract.


## World 3: Market Fundamentals
Arc: The world starts with why price moves. It then teaches how to read it (candles, trends, volume, volatility, timeframes) and how big a coin and the whole market are (market cap, liquidity, dominance). It ends by reading one coin page and working out profit.

| # | Mission | Learning goal | Key concepts (3-5) | Builds on |
|---|---|---|---|---|
| 1 | mf-01-supply-demand | Why a price goes up or down | price = last deal; more buyers, price climbs; more sellers, price drops; volume = how much traded, low-volume moves can fade; **24h change in %, and the biggest move ignoring up/down** | W1 cb-02 c4 (buyers and sellers set price) |
| 2 | mf-02-candlesticks | Read open, high, low, close from one candle | one candle = one time slot; body open to close, green bullish / red bearish; wick tops = high, bottoms = low; range = high - low | mf-01 (price moves) |
| 3 | mf-03-trends | Tell up, down and sideways apart | higher highs + higher lows = up; lower highs + lower lows = down; floor and ceiling = sideways; timeframe matters; **the game's rule: about 5%+ net move = trend, within 2% = sideways** | mf-02 (highs and lows) |
| 4 | mf-04-volume | Strong busy move vs weak quiet one | volume = money traded in a period; volume bars under candles; compare to the coin's usual volume; high volume = more trading behind a move (not more people); busy is not a direction | mf-01 c4 (volume), mf-02 (candles) |
| 5 | mf-05-volatility | Measure how jumpy a coin is | volatility = size and speed of swings; daily swing = (high - low) ÷ open × 100, averaged over 14 days; small coins swing more, stablecoins almost none; high volatility = risk both ways | mf-02 c4 (range), W1 cb-08 (stablecoins) |
| 6 | mf-06-timeframes | Read the same coin on 4-hour and daily candles | timeframe = candle length; six 4-hour candles = 1 day (first open, highest high, lowest low, last close); short frames noisy; check two timeframes | mf-02, mf-03 c4 |
| 7 | mf-07-market-cap | Compare large and small caps, not prices | cap = price × circulating supply; low price is not small; large caps need more money to move; small caps swing more | W1 cb-09 (market cap), mf-05 c3 |
| 8 | mf-08-liquidity | Why thin markets jump | liquidity = trade without moving price; thin market, few orders, jumps; spread = lowest ask - highest bid; volume hints at liquidity | mf-04 (volume), mf-07 c4 |
| 9 | mf-09-whole-market | Read total market cap and Bitcoin dominance | total cap = sum of all caps; dominance = BTC share in %; rising vs falling dominance; coins move with the market's 24h change | mf-07 (cap), mf-01 (24h change) |
| 10 | mf-10-coin-page | Put it together on one coin | price + 24h change; market cap + 24h volume; circulating vs max supply (a fixed limit, or none); chart range: recent high/low, where price sits | mf-01 to mf-09 |
| 11 | mf-11-buy-sell-profit | Profit, loss, % gain, fees | profit = sell - buy, loss if negative, paper vs realised; % change = (new - old) ÷ old × 100, negative for drops; $100 × (1 + %) = new value; fees cut profit | mf-10 c1 (24h change), W1 cb-10 |
| ★ | mf-mastery | Read price, candles and trends unaided | supply/demand; candle parts; bullish/bearish; trend structure (should also touch volume, market cap, % change) | all above |

Order problems:
- **% change and "24h change"** are needed in mf-01, mf-04 and mf-08 (market-pulse pulse-biggest-move) and in mf-09 (c4, q4, global-24h). They are defined in mf-10 c1 (24h change) and mf-11 c3 (% formula). Fix: move a one-line definition of "24h change (%)" into mf-01.
- **Support / resistance** words are used in mf-10 (range-finder prompts and options) and taught in W4 `rc-01-support-resistance`. Fix: drop the words in W3, or add a one-line preview in mf-10 c4.
- **Daily candles built from 4-hour data** are used in mf-03 trend-spotter and explained in mf-06 c2. Minor: the mf-03 intro just says "30-day chart". Fine, or mention it in mf-03.
- **Trend rule (5% / 2%)** is never taught before trend-spotter grades by it (mf-03, mf-06, mastery). Put it on an mf-03 card.
- **Volume taught twice** (mf-01 c4 and mf-04). Not wrong, but mf-04 should add something new ("compared with usual").
- **Overlap with W4**: mf-03 trends overlaps W4 `rc-03-highs-lows` (same HH/HL cards). No reorder needed; W4 adds swing points.
- Recommended reordering: none required. One optional move: mf-11 (percent and profit) could sit before mf-09 so % change is formal before dominance and the whole market's 24h %. The cheaper fix is the mf-01 card line above.
- Engineering: mf-08's market-pulse never asks about liquidity. Add a "most liquid?" question, or use a different challenge. mf-07's coin-ranking rank-btc-slice (0.01 BTC) is off-goal.


## World 4: Reading Charts
Arc: starts with levels (support, resistance, breakouts), then trend structure, then indicators built on averages (MA, then Bollinger and MACD) and momentum (RSI), then fair comparison in percent, and ends with a checklist that combines them all and trusts no single signal.

| # | Mission | Learning goal | Key concepts (3–5) | Builds on |
|---|---|---|---|---|
| 1 | rc-01-support-resistance | Find floors and ceilings where price turned before | support = where falls stopped; resistance = where rises stopped; levels are zones, more touches more attention; levels can break; roles flip; recent highest high and lowest low frame the range | W3.m2 candles (high/low); W3.m3 sideways ceiling/floor |
| 2 | rc-02-breakouts | Tell a real break from a false one | breakout = close beyond a level after a range; fakeout = poke past, close back inside; close beats wick; volume shows participation, can still fail | rc-01 levels; W3.m2 close vs wick; W3.m4 volume |
| 3 | rc-03-highs-lows | Read a trend from swing highs and lows | swing high / swing low; HH+HL = up, LH+LL = down; first lower low = change (past fact); mixed swings = unclear; how the live check scores a trend (5% / 2% rule) | W3.m3 trends |
| 4 | rc-04-moving-averages | Work out an MA and read price against it | average = sum of closes ÷ count; longer = smoother; above rising / below falling / crossing; always lags | W3.m6 timeframes (smoothing) |
| 5 | rc-05-candle-patterns | Spot doji, hammer, engulfing and know their limits | doji (open ≈ close); hammer (lower wick ≥ 2× body, body at top); bullish engulfing and bearish engulfing written out; patterns need context near levels | W3.m2 candles; rc-01 levels |
| 6 | rc-06-rsi | Read RSI and why it's never a signal alone | 0–100 scale, 14 periods; >70 overbought, <30 oversold (labels); can stay extreme in strong trends; past only | rc-03 trends |
| 7 | rc-07-bollinger | See bands widen and squeeze with volatility | middle line = 20-period MA; bands widen with swings, squeeze when calm; riding a band; squeeze is no forecast | rc-04 MA; W3.m5 volatility |
| 8 | rc-08-macd | MACD as the gap between fast and slow averages | fast 12 / slow 26; MACD line = fast − slow (below zero = fast under slow); signal line and bars; lags and flips in sideways markets | rc-04 MA |
| 9 | rc-09-compare-coins | Compare coins fairly with percent change | % change = (new − old) ÷ old × 100; same window; −50% then +50% ≠ even; past moves only | W3.m11 % gain |
| 10 | rc-10-chart-checklist | Read a chart step by step | trend first, then levels, then volume and timeframe; timeframes can disagree; several agreeing signals, never one | rc-01…rc-09; W3.m6 |
| ★ | rc-mastery | Show levels, trends, patterns, indicators and their limits | support; bearish engulfing; breakout; nothing predicts; % change; live range and MA reads | all above |

Order problems:
- None in the authored questions. Every concept is taught before it is tested.
- The live steps in rc-02, rc-05, rc-06, rc-07 and rc-08 test older Market Fundamentals skills instead of their own mission's topic. That is an order mismatch in spirit: the mission's new concept is never checked on real data.
- `trend-spotter` (rc-03, rc-06, rc-10) uses a scoring rule that is never taught. Teach the rule in rc-03, or change the scorer.
- No reordering recommended.


## World 5: Risk and Strategy
Arc: starts with how much you could lose (risk/reward, size, affordable loss, leverage), then ways to spread and pace risk (diversification, DCA, stops), then the mind (fear and greed, paper trading, why traders lose), and ends with writing your own rules.

| # | Mission | Learning goal | Key concepts (3–5) | Builds on |
|---|---|---|---|---|
| 1 | rs-01-risk-reward | Weigh possible loss against hoped-for gain | risk vs reward; big upside means big downside; risk:reward ratio (1:3) is a plan, not a promise; −50% needs +100% | W3.m5 volatility; W3.m11 % gain |
| 2 | rs-02-position-size | Risk a small fixed share per idea | position size (money in) vs risk (planned loss); risk = total × %; share = amount ÷ total × 100; small losses compound gently (2% vs 20%) | rs-01; W3.m9 share/dominance |
| 3 | rs-03-affordable-loss | Only money you can lose; never borrow; what leverage does | money you could lose completely; borrowed money is still owed at zero; leverage rule: your move = leverage × price move; a small move can wipe you out | rs-01, rs-02 |
| 4 | rs-04-diversification | Spread risk, and know crypto moves together | spreading across different things; only helps if they move differently; most coins follow Bitcoin on bad days; reduces, never removes | W3.m9 "tide lifts most boats" |
| 5 | rs-05-dca | DCA as a method; work out the average price | same amount at regular times; a fixed amount buys more units when cheap; average price = total spent ÷ total units; no guarantee | rs-01; W3.m11 |
| 6 | rs-06-stop-levels | Decide the exit before entering; stops can slip | plan the exit first; stop % = stop distance ÷ entry × 100; units = risk ÷ stop distance; slippage | rs-02 (risk per idea); W3.m5 daily swing |
| 7 | rs-07-fear-greed | Spot FOMO, panic selling, revenge trading | FOMO; panic selling; revenge trading; plan → feel → pause → reread plan | rs-06 (plan) |
| 8 | rs-08-paper-trading | Practise with pretend money; journal | paper trading = pretend money, real prices; limits (no fear, forgotten fees and slippage); journal entries; review for repeated habits | rs-06, rs-07 |
| 9 | rs-09-why-traders-lose | Name common ways traders lose | fees add up (count × fee; share of account); overtrading; no written rules; leverage and emotions | rs-03, rs-07; W3.m11 fees |
| 10 | rs-10-your-rules | Write simple personal rules and stick to them | write rules while calm; what they cover (money, risk per idea, exit, daily stop); a good rule is specific and checkable; rules about feelings and tips; follow, review, adjust calmly | rs-02, rs-06, rs-07, rs-08 |
| ★ | rs-mastery | Size risk, spot emotions, follow a plan | risk %; leverage maths; DCA average; correlation; revenge trading | all above |

Order problems:
- No question tests a concept before the mission that teaches it.
- Leverage maths in rs-mastery mq2 (10x, 5%) rests on rs-03 c3, which teaches one example, not the rule. Fix c3 rather than reordering.
- rs-02 teaches "risk per idea" before rs-06 teaches the stop that turns risk into a position size. Fine as an order, but rs-02 should say that position size gets worked out later with a stop (rs-06 c3), so the two meanings don't blur.
- No reordering recommended.


## World 6: Solana and On-chain
Arc: starts with what SOL does (staking), then the money apps built on Solana (DeFi, DEX pools), then what's on the chain and how to check it (tokens, memecoins, NFTs, airdrops, explorers), then AI agents as a new kind of user, and ends with one map of the ecosystem.

| # | Mission | Learning goal | Key concepts (3–5) | Builds on |
|---|---|---|---|---|
| 1 | so-01-staking | Validators, delegating, rewards and unstaking | validators check and add blocks; delegating keeps SOL yours but locked; commission = validator's cut of rewards; rewards vary and unstaking waits for the epoch (days); liquid staking = staked SOL as a usable token | W1.m4 validators; W1.m7 SOL |
| 2 | so-02-defi | Lending and swapping without a bank; smart-contract risk | DeFi = finance by smart contracts; lenders earn interest, borrowers lock collateral; liquidation sells collateral to repay the loan; bugs drain apps, audits don't guarantee; categories and market caps (DeFi, stablecoins, DEXs) | W1.m6 smart contracts; W1.m8 stablecoins; W3.m7 market cap |
| 3 | so-03-dex-pools | Swaps use pools; LPs; slippage | DEX swaps from your wallet; two-token pool, balance sets price; LPs earn swap fees, impermanent loss vs holding; pool depth and slippage (deeper = less); each DEX has its own pool, volume ÷ depth = how busy | W2.m7 DEX; W3.m8 liquidity; so-02 |
| 4 | so-04-tokens | SPL tokens and mint addresses; check by address | SPL token standard; mint address = unique ID (contract address elsewhere); one coin has a different token address per network (not the same as your wallet address); anyone can make a token; check the mint on the official site or explorer | W2.m5 networks and addresses; W1.m8 tokens |
| 5 | so-05-memecoins | Why memecoins are so risky | memecoin = attention, no product; hype spikes and crashes; rug pull (dump or pull liquidity); most go to zero; peak/all-time high and "% below peak" | W2.m9 rug pulls; so-03 liquidity; so-04 |
| 6 | so-06-nfts | What an NFT is, what you own, fake collections | unique vs identical tokens; you own the token, not the picture or copyright; verified collection or creator address; worth only what buyers pay | so-04 addresses; so-02 categories |
| 7 | so-07-airdrops | Real airdrop vs scam; never sign blindly | airdrops reward early users; unsolicited tokens are bait; "claim" links and malicious signatures drain wallets; read every signature, never type a seed phrase; ticker copies vs mint address | W2.m8 scams; so-04 mint; W2.m3 seed |
| 8 | so-08-onchain | Read transactions, holders, whales on an explorer | public chain, explorers (Solscan, Solana Explorer); a transaction's parts; top-holder concentration; whale moves are info, not a signal; seed and keys never on-chain; pool age, trades, buys vs sells | W1.m3 public ledger; W2.m5 explorer; so-03 pools |
| 9 | so-09-ai-agents | What an AI agent is; keep it on a short leash | agent acts within limits; reads data via APIs (CoinGecko); never a seed phrase, use a small separate wallet with spending limits; guaranteed profit = scam | W2.m3 seed; W2.m9 too good to be true |
| 10 | so-10-ecosystem | Place wallets, DEXs, lending, NFTs, payments, stablecoins on one map | wallets as the front door (Phantom, Solflare); DEXs and aggregators (Jupiter); stablecoins as DeFi's dollars; check each app before connecting; category sizes show where value sits | so-01…so-09 |
| ★ | so-mastery | Staking, DeFi, tokens, on-chain safety, agents | epoch wait; slippage, rug pull, airdrop, validator; mint check; reject unknown signatures; agent wallet limits | all above |

Order problems:
- so-02 live (`category-size`, focus defi) compares the NFT category before so-06 teaches NFTs. Fix: change the so-02 pair (e.g. DeFi vs stablecoins only, DEX vs memes after so-05), or accept NFTs as a name only.
- "Category" is first used in so-01's live step and never taught. Teach it in so-01 (or so-02) before the first category-size step.
- "Liquid staking" is tested in so-01 live with no card.
- "Peak / all-time high" is tested in so-05 live (and in W2 ws-09's hype-check before that) with no card in any world.
- "Ticker" is used in so-07 live (and W2 ws-08 before it) with no card in any world.
- so-04 live relies on "each network has its own token address", which conflicts with W2 ws-05 "one address works across EVM networks". Reconcile it in so-04 c2.
- No mission reordering recommended. The fixes are card lines and live-step focus.


