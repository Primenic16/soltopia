# Lesson audit: does a card teach what each question asks?

Done 2026-12-11 on branch `lessons-depth`. Every question in all 68 missions was checked against the learn cards of its own mission and every earlier one. Live (real-data) steps were checked against the questions their code generates (`src/lib/market/*.ts`).

- **TAUGHT**: a card states the fact.
- **PARTIAL**: a card hints, but the answer needs a word, number or rule no card states.
- **MISSING**: nothing teaches it.

## Totals

| World | Authored questions | Taught | Partial | Missing | Live steps |
|---|---|---|---|---|---|
| 1 Crypto Basics | 45 | 43 | 1 | 1 | 8 steps: 3 fine, 5 need untaught ideas (market cap, 0.01 BTC maths, % change, volume, peg) |
| 2 Wallets and Safety | 50 | 48 | 2 | 0 | 25 questions: 8 taught, 11 partial, 6 missing |
| 3 Market Fundamentals | 48 | 46 | 2 | 0 | 35 questions: 25 taught, 10 partial |
| 4 Reading Charts | 45 | 43 | 2 | 0 | 12 steps: 9 taught, 3 partial (trend-spotter); 5 off-topic |
| 5 Risk and Strategy | 45 | 39 | 6 | 0 | 10 steps answerable; 5 off-topic |
| 6 Solana and On-chain | 45 | 42 | 3 | 0 | 11 steps: all partial (untaught words) |
| **All** | **278** | **261** | **16** | **1** | |

## What this means

1. **Coverage looks fine, depth doesn't.** Almost every question is "taught", but only because the question repeats the card's own words. Cards are 15–20 words: one fact, no why, no example. A player can pass by matching words without understanding. That is the "too vague" feeling.
2. **The live steps are where answers aren't taught.** They test ideas from later missions or worlds: market cap before cb-09, % change before mf-11, support/resistance before rc-01, token addresses before so-04, NFTs before so-06, peaks / all-time highs and memecoins nowhere in time.
3. **Hidden rules.** `trend-spotter` grades by "5% or more = trend, within 2% = sideways", shown only after answering, while cards teach higher highs and higher lows. `exchange-check` asks "oldest exchange first" with no years shown.
4. **About 12 live steps don't test their mission's topic** (rc-02, rc-05 to rc-08, rs-03 to rs-05, so-07, so-08, mf-08). They reuse a generic challenge.
5. **Facts to fix:** fees partly burned (ws-06 c1); staked SOL is locked until unstaked (so-01 q2); "only risk can be set in advance" overstates it (rs-01 c1); a 5% stop shown only with a $100 entry (rs-06); volume taught as "number of traders" (mf-04); wallet address vs token address never told apart (ws-05 vs so-04), and the token-address live prompt models sending coins to a token's own address.

Per-mission detail follows, world by world.

## World 1: Crypto Basics (`crypto-basics`)
Summary: 45 authored questions: 43 taught, 1 partial, 1 missing. Plus 8 live steps (about 22 live questions): 3 steps taught, 5 partial or missing.
Biggest themes:
- **The questions only look covered because they repeat the card's own words.** Every card is 15–20 words, one sentence of fact. A player can answer by matching words without understanding. Nothing explains *why* (why a fixed supply matters, why a changed block breaks the chain, why a stablecoin can slip).
- **No real-life examples.** Only one card (cb-09 c4) has a worked example. None has an everyday analogy.
- **Live steps test things World 1 never teaches**: market cap (ranked in cb-02 and cb-06, taught in cb-09), "0.01 BTC = ?" fractions, 24h % change, "biggest move up or down", volume, "within a cent of $1", circulating vs max supply.
- **Max supply is tested in cb-09 but never taught** (only Bitcoin's 21 million is mentioned).

### cb-01-money — What is money?
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | swap, save, measure | TAUGHT | c2 (one line, no examples) |
| q2 | choice | banks update records on a card payment | TAUGHT | c3 |
| q3 | fill | money works because people agreed | TAUGHT | c1 |
| q4 | choice | price tag = measuring worth | TAUGHT | c2 names "measure" but never shows a price tag; answer by elimination |
Cards to add/expand: barter (why money exists); what makes good money (hard to copy, divisible, portable), which sets up the "copy problem" crypto solves; central bank vs commercial bank by name; a card payment is a record change, not coins moving.

### cb-02-what-is-crypto — What is cryptocurrency?
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | network keeps record; buyers/sellers set price; cryptography proves | TAUGHT | c1, c2, c4 |
| q2 | fill | cryptography "locks" | TAUGHT | c2 |
| q3 | choice | Bitcoin first | TAUGHT | c3 |
| q4 | choice | price not guaranteed | TAUGHT | c4 |
| LIVE | coin-ranking | 0.01 BTC = price ÷ 100; rank by market cap; price × coins | MISSING | Fractions of a coin and market cap are not taught until cb-05 c4 and cb-09 |
Cards to add/expand: the double-spend (copy) problem; signing with a secret key (wax-seal analogy); buying a slice of a coin and the ÷100 maths; a first look at market cap.

### cb-03-blockchain — What is a blockchain?
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | fill | block = group of payments | TAUGHT | c2 |
| q2 | order | edit, links break, copies disagree | TAUGHT | c3 says it, but never says *why* links break (no hash/fingerprint idea) |
| q3 | choice | thousands of computers | TAUGHT | c1 |
| q4 | choice | records are public | TAUGHT | c4 |
Cards to add/expand: the fingerprint (hash) that links blocks; how a payment gets checked and confirmed; what a block explorer is.

### cb-04-decentralisation — Who runs it?
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | decentralised, nodes, validators | TAUGHT | c1, c2 |
| q2 | choice | validators check and add blocks | TAUGHT | c2 |
| q3 | choice | one node offline, others keep going | TAUGHT | c3 |
| q4 | fill | nobody can undo a wrong send | TAUGHT | c4 |
Cards to add/expand: centralised vs decentralised side by side; what a node actually does; how they agree (consensus, in one plain line); validators = miners on Bitcoin.

### cb-05-bitcoin — Bitcoin, the first one
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | 2009, 21 million, miners | TAUGHT | c1, c2, c3 |
| q2 | choice | Satoshi Nakamoto | TAUGHT | c1 |
| q3 | fill | satoshis | TAUGHT | c4 |
| q4 | choice | miners add blocks, secure network | TAUGHT | c3 |
| LIVE | supply-check | share of 21M already out; which coin has a fixed max; price × supply | PARTIAL | "Circulating vs max supply" never defined; "only Bitcoin has a max" never said; market cap not taught yet |
Cards to add/expand: the halving and why new coins slow down; circulating vs max supply; ETH and SOL have no fixed max; why a fixed supply matters ("digital gold").

### cb-06-ethereum — Ethereum and smart contracts
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | choice | runs smart contracts | TAUGHT | c1 |
| q2 | match | smart contract, dapp, ETH | TAUGHT | ETH is named only inside the gas card (c4) |
| q3 | fill | gas is a fee | TAUGHT | c4 |
| q4 | choice | dapp = app on a blockchain | TAUGHT | c3 |
| LIVE | coin-ranking | market cap ranking, 0.01 BTC maths | MISSING | Same as cb-02 |
Cards to add/expand: a card for ETH itself; vending-machine analogy; bugs in contracts run too; why gas rises when busy.

### cb-07-solana — Solana, Soltopia's home
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | choice | fast, cheap | TAUGHT | c1, c2 |
| q2 | fill | SOL | TAUGHT | c3 |
| q3 | match | 2020, fraction of a cent, staking | TAUGHT | c1, c2, c3 |
| q4 | choice | low fees make small payments practical | TAUGHT | c2 |
| LIVE | market-pulse | 24h % change up/down; biggest move up *or down*; volume = money traded; most traded | MISSING | % change, "ignore the sign" and volume are taught only in World 3 |
Cards to add/expand: reading a 24h change; volume.

### cb-08-coins-tokens — Coins, tokens and stablecoins
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | BTC/ETH/SOL to chains | TAUGHT | c1 |
| q2 | choice | stablecoin holds a fixed price | TAUGHT | c3 |
| q3 | fill | USDC runs on other chains, so it's a token | PARTIAL | Needs the step "runs on someone else's chain → token" applied to USDC; no card says USDC is a token |
| q4 | choice | can lose $1 if trust breaks | TAUGHT | c4 |
| LIVE | stablecoin-peg | "within a cent of $1"; which one is the stablecoin; calmer coin | PARTIAL | "Peg" and the one-cent check aren't taught; "calmer" isn't linked to stablecoins |
Cards to add/expand: say USDC and USDT are tokens; what stablecoins are used for; the peg and the one-cent check; a real example of a stablecoin slipping (USDC, March 2023).

### cb-09-market-cap — Price, supply and market cap
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | choice | price × circulating supply | TAUGHT | c3 |
| q2 | order | rank four coins by market cap | PARTIAL→TAUGHT | c4 has one worked example; no help with billions vs millions |
| q3 | choice | low price ≠ small network | TAUGHT | c4 |
| q4 | match | includes **max supply** | MISSING | Max supply is never defined |
| LIVE | supply-check | as cb-05 | TAUGHT (after this mission) | |
Cards to add/expand: max supply; a worked example with different numbers from the mastery question; reading billions and millions.

### cb-10-myths — Crypto myths
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | three myths | TAUGHT | c1–c3 |
| q2 | choice | payments are public | TAUGHT | c2 |
| q3 | choice | big coins halved many times | TAUGHT | c3 |
| q4 | fill | afford to lose | TAUGHT | c4 (never says what "afford to lose" means) |
Cards to add/expand: "afford to lose" in plain terms; survivorship ("everyone's getting rich"); "only for criminals".

### cb-mastery
All five questions are answerable from missions 1–10. The two live steps (supply-check, stablecoin-peg) need the cb-05 and cb-08 additions above. Its single card is fine for a test; it should not teach.


## World 2: Wallets and Safety (`wallets-safety`)
Summary: 50 authored questions: 48 taught, 2 partial, 0 missing. Plus 25 live questions (9 live steps): 8 taught, 11 partial, 6 missing. Total 75: 56 taught, 13 partial, 6 missing.
Biggest themes:
- The authored questions are well covered. The gaps are almost all in the live steps.
- **Token (contract/mint) address is never taught**, but 4 live steps test it (token-address x2, ticker-check x2). It is taught in W6 `so-04-tokens`. Worse, card `ws.real.card2` says "One address works across them", and the live question then expects "Each network has **its own** address". The two kinds of address are never told apart: your wallet address vs a token's address.
- **`exchange-check` "Oldest exchange first" (ex-oldest) can't be answered.** No years are shown, only names. It is pure trivia, and it is used in ws-04 and ws-07.
- **Hype-check uses untaught words**: all-time high/peak, % below peak, 7-day swing "up or down", meme coins. Meme coins come in W6 `so-05`.
- **"Ticker" is never defined.** "Contract address proves the token" is untaught.
- One live prompt is factually risky. `token-address` asks "Send Tether to <Tether's token address>". You never send coins to a token's own address. The prompt teaches the wrong habit.

Verdict per live question: each generated question id is one row (the server may skip a question when the data is unclear).

### ws-01-wallet — What is a wallet?
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | blockchain records; keys prove; hot = online app; cold = offline | TAUGHT | c1, c2, c3 |
| q2 | choice | coins stay on-chain when the phone is lost | TAUGHT | c4 |
| q3 | fill | hardware = cold | TAUGHT | c3 |
| q4 | choice | no keys, no backup = nobody can recover | TAUGHT | c4 |
Cards to add/expand: none needed. Optional: c4 says "a backup" before the seed phrase is named (ws-03). Add "(your seed phrase, next mission)".

### ws-02-address-key — Address vs private key
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | choice | share the public address to receive | TAUGHT | c1 |
| q2 | match | address safe; key signs; blockchain public | TAUGHT | c1, c2, c4 (+ W1 cb-03 c4) |
| q3 | fill | address made from private key | TAUGHT | c3 |
| q4 | choice | stranger with address sees balance/history | TAUGHT | c4 |
Cards to add/expand: none.

### ws-03-seed-phrase — The seed phrase
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | 12/24 words; full control; paper/metal; support never asks | TAUGHT | c1-c4 |
| q2 | choice | support asking = scam | TAUGHT | c3 |
| q3 | fill | paper | TAUGHT | c4 |
| q4 | choice | never type seed into a site | TAUGHT | c3 |
Cards to add/expand: none.

### ws-04-custody — Custodial vs self-custody
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | who holds keys: exchange / you / hardware offline | TAUGHT | c1, c2, c4 |
| q2 | choice | meaning of "not your keys, not your coins" | TAUGHT | c3 |
| q3 | choice | lost self-custody seed = nobody restores | TAUGHT | c2. Wording: "restore it" (the seed phrase) is odd. You restore a wallet, not a phrase. Say "Who can get your coins back?" |
| q4 | fill | custodial resets a lost password | TAUGHT | c4 |
| LIVE exchange-check (custody): ex-custody | fill | exchange holds keys; you hold your own | TAUGHT | c1, c2 |
| LIVE exchange-check (custody): ex-oldest | order | founding years of 3 exchanges | MISSING | Only names are shown, no years. It can't be answered from the screen and is off-goal for custody. Drop it for this focus (keep only ex-custody), or show the years. |
Cards to add/expand: none for the authored questions. Engineering fix: the custody focus should not include ex-oldest.

### ws-05-real-wallets — Real wallets: Solana and EVM
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | choice | 0x = Ethereum/EVM | TAUGHT | c1 |
| q2 | match | Solflare = Solana wallet; Rabby = EVM; Ledger = hardware | TAUGHT | Only in the link notes of c3/c4/c5. If the notes are collapsed or small, this becomes name trivia. Put the three names in the card bodies. |
| q3 | fill | EVM shared by Base/Arbitrum/Polygon | TAUGHT | c2 |
| q4 | choice | official site, typed yourself | TAUGHT | c3 "official sites", c6 "trusted links". "Typed yourself" is only taught in ws-08 c1. Add it to c6. |
| q5 | choice | hardware keeps keys offline | TAUGHT | c5 |
| LIVE network-check (usd-coin): net-which-solana | match | no 0x = Solana; 0x = EVM | TAUGHT | c1 |
| LIVE network-check: net-0x-family | choice | 0x = EVM | TAUGHT | c1, c2 |
| LIVE network-check: net-count | choice | one token exists on many networks, each with its own token address; count the table rows | PARTIAL | Countable from the table. But no card says a token like USDC exists on many networks with a different token address on each. c2 "One address works across them" (your wallet address) clashes with this. |
Cards to add/expand:
- c1: replace "Solana addresses mix letters and numbers" (0x addresses do too). Say: "Solana addresses have no 0x and are 32-44 characters. EVM addresses start with 0x."
- New or expanded card: "Your wallet address vs a token's address". Your EVM wallet address is the same on Base, Arbitrum and Polygon. A token like USDC has its own token address (contract) on each network, and they differ. You send to a wallet address, never to a token's address.

### ws-05-sending — Sending crypto
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | fill | malware swaps copied addresses | TAUGHT | c1 |
| q2 | choice | sends are final | TAUGHT | c3 (+ W1 cb-04 c4) |
| q3 | choice | switch network to Solana | TAUGHT | c2 |
| q4 | order | paste > check > test > big send | TAUGHT | c1, c4 |
| LIVE token-address (tether): addr-different | fill | each network has its own token address | MISSING | Not taught anywhere before W6 so-04. ws-05-real-wallets c2 suggests the opposite ("the same"). |
| LIVE token-address: addr-pick-network | choice | no 0x = Solana | PARTIAL | The rule is taught (ws-05-real-wallets c1), but the premise is wrong. "Send Tether to <Tether's token address>" tells players to send to a token contract/mint. Rephrase: "This is Tether's token address. Which network is it on?" |
| LIVE token-address: addr-lookalike | choice | check first and last characters | TAUGHT | c1. Note: the fake differs inside the first 6-8 characters, so "check the start" is what catches it. That matches c1. |
Cards to add/expand:
- The wallet-vs-token-address card (above). Or move this live step to after a card that teaches it.
- Optional: "Test first" (c4) could say what a block explorer shows. It is not tested now.

### ws-06-fees — Network fees
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | validators get fees; SOL pays on Solana; ETH on Ethereum | TAUGHT | c1, c2. Fact is simplified (see below). |
| q2 | choice | USDC send needs SOL for the fee | TAUGHT | c2 |
| q3 | fill | fees rise when busy | TAUGHT | c3 |
| q4 | choice | check the total | TAUGHT | c4 |
Cards to add/expand:
- Accuracy: c1 "Every transaction pays a small fee to validators" is not quite right. On Ethereum the base fee is burned and only the tip goes to validators. On Solana half the base fee is burned, and priority fees go to the validator. Safer: "pays a small fee. Part goes to validators (some is burned)." Then q1's right side can stay "Receive network fees" or become "Get paid fees".

### ws-07-exchanges — Exchanges: CEX and DEX
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | CEX company; DEX program; volume = amount traded | TAUGHT | c1, c2, c4 |
| q2 | choice | DEX: you keep keys | TAUGHT | c2 |
| q3 | fill | anyone can list on a DEX | TAUGHT | c3 |
| q4 | choice | high volume = lots of trading | TAUGHT | c4 |
| LIVE exchange-check (exchanges): ex-volume | bar-pick | pick the highest volume (shown in BTC) | TAUGHT | c4. The explain mentions "easier to buy and sell near the shown price" (liquidity), which is only taught in W3 mf-08. Fine as an extra. |
| LIVE exchange-check: ex-oldest | order | founding years | MISSING | No years shown. Trivia, and no card is about exchange age or track record. Show the year on each item, or replace it with a question the data shows. |
Cards to add/expand:
- c1 says a CEX "holds your coins". ws-01 taught "coins live on the chain". Say "holds the keys to your coins" to stay consistent (q1 right side too).
- If ex-oldest stays: a card line "A longer track record is one thing to check. It is not a guarantee." Show the years.

### ws-08-scams — Scams 101
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | 4 red flags to scam types | TAUGHT | c1-c4 |
| q2 | choice | close look-alike; use bookmark | TAUGHT | c1 |
| q3 | fill | send-first giveaways keep it | TAUGHT | c3 |
| q4 | choice | don't sign on an unknown site | TAUGHT | c4 |
| LIVE ticker-check (pepe): tick-count | choice | many coins share one ticker | PARTIAL | Readable from the table. But "ticker" is never defined, and no card says copycat tokens reuse a famous name or ticker. |
| LIVE ticker-check: tick-original | choice | biggest = rank #1 by market cap | PARTIAL | The table note explains rank, and W1 taught market cap. No card links "real, original token" to "highest market-cap rank". Also "real" is shaky: rank shows size, not authenticity. |
| LIVE ticker-check: tick-safe | match | contract address proves the token; ticker easy to copy; unasked DM = warning | MISSING | "Contract address" and "ticker" are never taught in W1-W2. Mint addresses are taught in W6 so-04. Only "Unasked DM" is taught (c2). |
Cards to add/expand:
- New card "Fake tokens copy names": a ticker is a coin's short symbol (SOL, PEPE). Anyone can make a token with the same name or ticker. Only the token's address (its contract or mint) proves which one is real. Check it on the official site or CoinGecko.
- Hook to rank: "The real one is usually the biggest by market cap. Check the address anyway."

### ws-09-too-good — Too good to be true
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | choice | guaranteed returns = red flag | TAUGHT | c1 |
| q2 | match | anon team + unlocked liquidity = rug signs; volume spike = pump; rush = pressure | PARTIAL | It can be matched by keywords, but "liquidity not locked" is never explained. Liquidity is taught in W3 mf-08, and locked liquidity nowhere. |
| q3 | order | launch > buyers come in > team takes money | PARTIAL | c2 never mentions buyers. The middle step is inferred. Add "people buy in" to c2. |
| q4 | fill | feel rushed, slow down | TAUGHT | c4 |
| LIVE hype-check (meme-token): hype-ath | choice | % below all-time high; bucket it | PARTIAL | The number is on the bar, but "peak / all-time high" and "% below peak" are never taught. "Meme coin" is undefined until W6 so-05. |
| LIVE hype-check: hype-far-count | choice | count bars beyond -75% | PARTIAL | Same: the -75% reading of "below peak" is not taught. |
| LIVE hype-check: hype-7d | bar-pick | biggest 7-day % move, ignoring up/down | PARTIAL | "Biggest swing, up or down" means comparing sizes ignoring the sign. Not taught. 7-day % change not taught in W1-W2. |
Cards to add/expand:
- c2: "Liquidity is the money in a token's trading pool. Locked liquidity can't be pulled out by the team. Unlocked liquidity can vanish." Add "Buyers pile in."
- New card for the live step: "A peak, or all-time high, is the highest price ever. '-80%' means 80% below that peak. Hyped coins often fall far from their peak." Also define meme coin in one line: a coin built on a joke or trend.
- One line: "A swing of -12% is bigger than +5%. Compare the size, not the direction."

### ws-10-checklist — Your safety checklist
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | send rule; exchange holds keys; guaranteed = red flag | TAUGHT | c2, c3, c4 |
| q2 | fill | offline | TAUGHT | c1 |
| q3 | choice | walk away from guaranteed 20% | TAUGHT | c4 |
| q4 | choice | keep SOL for fees | TAUGHT | c2 |
| LIVE token-address (usd-coin): addr-different | fill | each network has its own token address | MISSING | As in ws-05-sending. Never taught; contradicted by ws-05-real-wallets c2. |
| LIVE token-address: addr-pick-network | choice | no 0x = Solana | PARTIAL | Rule taught; "Send USDC to <USDC's token address>" premise is wrong (see ws-05-sending). |
| LIVE token-address: addr-lookalike | choice | check start/end | TAUGHT | c2 |
Cards to add/expand: c2 could add "A token has a different address on each network". Better: teach it once in ws-05-real-wallets.

### ws-mastery — Wallets and Safety Mastery
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| mq1 | match | address / key / seed | TAUGHT | ws-02, ws-03 c1 |
| mq2 | choice | refuse "support" | TAUGHT | ws-03 c3, ws-08 c2 |
| mq3 | choice | exchange = custodial | TAUGHT | ws-04 |
| mq4 | choice | stop, pick matching network | TAUGHT | ws-05-sending c2 |
| mq5 | fill | fees in SOL | TAUGHT | ws-06 c2 |
| LIVE ticker-check (shiba): tick-count | choice | shared ticker | PARTIAL | Ticker undefined (see ws-08). |
| LIVE ticker-check: tick-original | choice | biggest by rank | PARTIAL | See ws-08. |
| LIVE ticker-check: tick-safe | match | contract address proves the token | MISSING | See ws-08. |
| LIVE network-check (tether): net-which-solana | match | 0x vs no 0x | TAUGHT | ws-05-real-wallets c1 |
| LIVE network-check: net-0x-family | choice | 0x = EVM | TAUGHT | ws-05-real-wallets c1-c2 |
| LIVE network-check: net-count | choice | token on many networks | PARTIAL | See ws-05-real-wallets. |
Cards to add/expand: none here once the ws-05 and ws-08 cards exist. Note: mastery doesn't test hot vs cold, fees totals, DEX, or rug pulls. Fine for 5 questions.

### Other flags
- Two missions are both numbered `ws-05` (`ws-05-real-wallets`, `ws-05-sending`). Harmless in code, but confusing in docs.
- Distractors: no ambiguous right answers found in the authored questions. ws-04 q3 wording ("restore it") is the only unclear stem.


## World 3: Market Fundamentals (`market-fundamentals`)
Summary: 48 authored questions: 46 taught, 2 partial, 0 missing. Plus 35 live questions (13 live steps): 25 taught, 10 partial, 0 missing. Total 83: 71 taught, 12 partial, 0 missing.
Biggest themes:
- The authored questions are well matched to their cards. The weak spots are live steps that need an untaught rule or word.
- **Percent change and "24h change" are used before they are taught.** market-pulse "biggest 24h move, up or down" appears in mf-01, mf-04 and mf-08, and mf-09 uses the 24h change. But "24h change" is first defined in mf-10, and "% change = (new - old) ÷ old" only in mf-11. The idea "biggest move ignoring the sign" is never taught.
- **The trend-spotter answer uses a hidden rule**: a 5%+ net move is a trend, within 2% is sideways. The cards teach higher highs and higher lows. A real chart can end +6% with messy swings. The player reads structure, but the game grades by % change.
- **Volume is taught as "number of traders"** (mf-04 c3, q2, q3). Volume is money traded; one whale can make high volume.
- **range-finder (mf-10) uses "support" and "resistance"**, which are taught in W4 rc-01. The answers don't need the words, but the prompt and options use them.
- **Mastery checks only mf-01 to mf-03.** Volume, volatility, market cap, liquidity, the whole market and profit are never re-tested.

### mf-01-supply-demand — Supply, demand and price
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| m1-q1 | order | more buyers > offer more > deals land higher > price climbs | TAUGHT | c1, c2 |
| m1-q2 | fill | price = last deal | TAUGHT | c1 |
| m1-q3 | choice | low-volume jump may not hold | TAUGHT | c4 |
| m1-q4 | match | buyers up; sellers down; tiny volume fades | TAUGHT | c2-c4 |
| LIVE market-pulse: pulse-sol-direction | fill | up = buyers pushed; down = sellers | TAUGHT | c2, c3 |
| LIVE market-pulse: pulse-biggest-move | bar-pick | biggest % move ignoring sign | PARTIAL | "24h % change" not defined until mf-10/mf-11. "Up or down, the bigger size wins" is never stated. |
| LIVE market-pulse: pulse-most-volume | bar-pick | highest volume | TAUGHT | c4 |
Cards to add/expand:
- c4 or a new line: "24h change: how far price moved since this time yesterday, in %. -6% is a bigger move than +3%."

### mf-02-candlesticks — Understanding candlesticks
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| m2-q1 | fill | close < open = bearish | TAUGHT | c2 |
| m2-q2 | match | wick tops/bottoms = high/low; body = open to close | TAUGHT | c2, c3 |
| m2-q3 | chart-pick | find close > open | TAUGHT | c2. The chart is correct (candle 3: 96 to 103). |
| m2-q4 | choice | range = 120 - 90 = 30 | TAUGHT | c4 |
| LIVE candle-reader: candle-kind | choice | bullish/bearish | TAUGHT | c2 |
| LIVE candle-reader: candle-widest | chart-pick | tallest candle, wicks included | TAUGHT | c4 |
| LIVE candle-reader: candle-majority | choice | count green vs red | TAUGHT | c2 |
Cards to add/expand: none.

### mf-03-trends — Identifying market trends
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| m3-q1 | match | HH/HL up; LH/LL down; range sideways | TAUGHT | c1-c3 |
| m3-q2 | choice | read a downtrend from the chart | TAUGHT | c2. Chart nit: highs 110, 110 and lows 100, 100 repeat, so it's not strictly "lower highs, lower lows". Make each a little lower. |
| m3-q3 | fill | stuck in a band = sideways | TAUGHT | c3 |
| m3-q4 | choice | short drop doesn't break the daily trend | TAUGHT | c4 |
| LIVE trend-spotter: trend-read | choice | call up/down/sideways on a real 30-day chart | PARTIAL | Graded by a hidden rule (5%+ net move with the line pointing that way = trend; within 2% = sideways). The cards teach HH/HL structure. State the game's rule on a card, or grade by structure. The chart is daily candles built from 4-hour data, which isn't explained until mf-06. |
| LIVE trend-spotter: trend-end-vs-start | choice | last close vs first open | TAUGHT | mf-02 c1-c2 |
Cards to add/expand:
- c3 or c4: "Quick check: if price ended 5% or more above or below where it started, call it a trend. Within about 2%: sideways." (or change the grading rule).

### mf-04-volume — Volume
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | volume; tall bar busy; short bar quiet | TAUGHT | c1, c2 |
| q2 | fill | low volume = "few" traders | TAUGHT | c3. Accuracy: volume measures money traded, not head count. Change to "little trading" / "little money". |
| q3 | choice | traded more than usual = more behind the move | PARTIAL | "More than usual" (compare volume to the coin's own normal) is not on any card. c3 only says "high volume". Same head-count issue: "More traders behind?" should be "More trading behind?" |
| q4 | choice | volume says busy, not direction | TAUGHT | c4 |
| LIVE market-pulse: pulse-sol-direction | fill | buyers vs sellers | TAUGHT | mf-01 |
| LIVE market-pulse: pulse-biggest-move | bar-pick | biggest % move ignoring sign | PARTIAL | As mf-01. |
| LIVE market-pulse: pulse-most-volume | bar-pick | highest volume | TAUGHT | c1 |
Cards to add/expand:
- c3: "Compare volume with the coin's usual volume. More than usual = more trading behind the move." Replace "many traders" with "more money traded".
- Overlap: mf-01 c4 already teaches volume. Fine as a recap, but mf-04 should add the "compared with usual" idea.

### mf-05-volatility — Volatility
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | choice | 12% > 1% swing | TAUGHT | c1 |
| q2 | fill | (110 - 90) ÷ 100 = 20% | TAUGHT | c2 |
| q3 | choice | wide candles = jumpy | TAUGHT | c1 |
| q4 | order | stablecoin < Bitcoin < small coin | TAUGHT | c3 |
| LIVE volatility-check: vol-most | bar-pick | highest average daily range | TAUGHT | c2 |
| LIVE volatility-check: vol-typical | choice | estimate SOL's average daily swing into a bucket | PARTIAL | Must eyeball an average of 14 bars. c2 says "average 14 days" but doesn't practise reading it. Show the average on the chart, or add an authored warm-up. The live data divides by the open; c2 says "% of price". Fine, but say "of the day's open". |
| LIVE volatility-check: vol-widest | choice | tallest bar's % into a bucket | TAUGHT | c2 |
Cards to add/expand:
- c2: "Daily swing = (high - low) ÷ the day's open × 100." Add a worked example of averaging 3 days.

### mf-06-timeframes — Timeframes
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | fill | six 4-hour candles = 1 day | TAUGHT | c2 (the card gives the answer away. Fine for a beginner.) |
| q2 | choice | day high = max of six highs (110) | TAUGHT | c2. The chart is correct. |
| q3 | order | 30m > 4h > 1d > 1w noisiest first | TAUGHT | c1, c3 |
| q4 | choice | different timeframes | TAUGHT | c4 |
| LIVE trend-spotter: trend-read | choice | daily trend call | PARTIAL | Same hidden 5%/2% rule as mf-03. |
| LIVE trend-spotter: trend-end-vs-start | choice | first open vs last close | TAUGHT | c2 |
Cards to add/expand: none beyond the mf-03 rule card.

### mf-07-market-cap — Market cap in action
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | fill | $2 × 50M = $100M | TAUGHT | c1 |
| q2 | choice | can't tell without supply | TAUGHT | c2 |
| q3 | match | cap formula; large caps hard to move; small caps swing | TAUGHT | c1, c3, c4 |
| q4 | choice | $10M vs $100M = Y | TAUGHT | c1 |
| LIVE coin-ranking: rank-btc-slice | choice | 0.01 × BTC price | PARTIAL | Decimal maths (0.01 = one hundredth) not taught, and off-goal for market cap. W1 cb-05 teaches satoshis, not 0.01 BTC. Drop it for this mission, or add a line. |
| LIVE coin-ranking: rank-biggest | order | order caps from the bars | TAUGHT | c1, c3 |
| LIVE coin-ranking: rank-price-vs-cap | choice | $1 stablecoin vs SOL by cap | TAUGHT | c2 |
Cards to add/expand:
- Only if rank-btc-slice stays: "Coins split into pieces. 0.01 BTC costs one hundredth of 1 BTC's price."

### mf-08-liquidity — Liquidity
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | liquid; thin; spread | TAUGHT | c1-c3 |
| q2 | choice | few buyers near the price | TAUGHT | c2. Distractor "Everyone sold at once" is weak but wrong (the stem says one big sell). |
| q3 | fill | 101 - 99 = 2 | TAUGHT | c3. Clarity: "best buy offer" = highest price a buyer offers; "best sell offer" = lowest a seller asks. Say so. |
| q4 | choice | low volume makes selling hard | TAUGHT | c4 |
| LIVE market-pulse: pulse-sol-direction | fill | buyers vs sellers | TAUGHT | mf-01 |
| LIVE market-pulse: pulse-biggest-move | bar-pick | biggest % move | PARTIAL | As mf-01, and off-topic for liquidity. |
| LIVE market-pulse: pulse-most-volume | bar-pick | highest volume | TAUGHT | c4. But no live question asks about liquidity itself, though the intro promises "volume is a clue to how liquid each market is". |
Cards to add/expand:
- c3: name the two sides: "best buy offer (highest bid), best sell offer (lowest ask)".
- Engineering/content: this live step should ask "Which market is likely most liquid?" (answer = most volume). Otherwise swap it for a different challenge.

### mf-09-whole-market — The whole market
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | fill | dominance = share | TAUGHT | c2 |
| q2 | choice | 600 ÷ 1,000 = 60% | TAUGHT | c2 |
| q3 | match | total cap; dominance up/down | TAUGHT | c1, c3 |
| q4 | choice | SOL moved with the market | TAUGHT | c4 (uses "24h change", first defined in mf-10. Order issue, see map.) |
| LIVE global-market: global-dominance | choice | over/under half | TAUGHT | c2 |
| LIVE global-market: global-total | choice | read the total off the donut | TAUGHT | c1 |
| LIVE global-market: global-24h | choice | whole market up/down | TAUGHT | c4 |
Cards to add/expand: none (once "24h change" is taught earlier).

### mf-10-coin-page — Reading a coin page
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | 24h volume; 24h change; circulating; max | TAUGHT | c1-c3 |
| q2 | choice | +5% = 5% higher than 24h ago | TAUGHT | c1 |
| q3 | choice | last close 108 in a 90-110 range = near top | TAUGHT | c4 + mf-02 c3/c4. The chart is correct. |
| q4 | fill | "no ___ limit" = fixed | PARTIAL | The card says "hard cap", never "fixed limit". Add "a fixed limit" to c3. |
| LIVE range-finder: range-top | choice | highest high in 14 days | TAUGHT | c4. The prompt adds "(resistance)", a word taught only in W4 rc-01. |
| LIVE range-finder: range-bottom | choice | lowest low | TAUGHT | c4. "(support)" is a W4 word. |
| LIVE range-finder: range-where | choice | last close near top/bottom | TAUGHT | c4. Options say "close to resistance/support" (W4 words). |
Cards to add/expand:
- c3: "Max supply: the hard cap, a fixed limit on how many coins can ever exist."
- c4: either add "The recent high is often called resistance, the low support (more in World 4)", or remove those words from range-finder for W3.

### mf-11-buy-sell-profit — Buying, selling and profit
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | fill | 65 - 50 = $15 | TAUGHT | c1 |
| q2 | choice | 60 - 80 = $20 loss | TAUGHT | c2 |
| q3 | order | sell - buy > ÷ buy > × 100 | TAUGHT | c1, c3 |
| q4 | choice | $10 - $4 = $6 | TAUGHT | c4 |
| LIVE percent-change: pct-week | choice | (new - old) ÷ old, incl. negatives, into a bucket | PARTIAL | c3 teaches % gain on a trade, not % change of a price. Negative % is not shown. |
| LIVE percent-change: pct-hundred | choice | $100 × (1 + change) | PARTIAL | "New value = start × (1 + % change)" is not taught. The "flip" distractor (the opposite sign) is a fair trap only once that is taught. |
Cards to add/expand:
- c3: "Same formula for any price move: (new - old) ÷ old × 100. A drop gives a negative %."
- New line: "$100 that moves +8% becomes $108; -8% becomes $92."

### mf-mastery — Market Fundamentals Mastery
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| mfx-q1 | fill | more sellers = fall | TAUGHT | mf-01 c3 |
| mfx-q2 | chart-pick | find close < open | TAUGHT | mf-02 c2. The chart is correct (candle 3: 105 to 99). |
| mfx-q3 | match | range; body; high | TAUGHT | mf-02 c2-c4 |
| mfx-q4 | choice | LH/LL = downtrend | TAUGHT | mf-03 c2 |
| LIVE candle-reader: kind / widest / majority (3) | mixed | candle reading | TAUGHT | mf-02 |
| LIVE trend-spotter: trend-read | choice | trend call | PARTIAL | Hidden 5%/2% rule (mf-03). |
| LIVE trend-spotter: trend-end-vs-start | choice | first vs last | TAUGHT | mf-02 |
Cards to add/expand: none. Coverage gap: mastery only re-tests mf-01 to mf-03. Its goal says "price, candles and trends", but the world also teaches volume, volatility, timeframes, market cap, liquidity, whole market, coin page and profit. At least swap one authored question for a market-cap or %-change one.

### Facts that look wrong or loose
- mf-04 c3/q2/q3: "many/few traders" for high/low volume. Volume is money traded, not the number of people.
- mf-03 m3-q2 chart: repeated highs (110, 110) and lows (100, 100). The pattern is not strictly lower highs and lower lows.
- mf-05 c2 "% of price" vs live "÷ open": tiny mismatch.
- trend-spotter explain "Our rule: 5% or more..." appears only after the answer.


## World 4: Reading Charts (`reading-charts`)
Summary: 45 questions, 43 taught, 2 partial, 0 missing. Plus 12 live steps: 9 taught, 3 partial (all `trend-spotter`). Biggest themes: the authored questions are well covered by their cards. The problems are in the live steps. (1) `trend-spotter` labels its answers "higher highs and higher lows", but it scores them by a hidden rule: a net move of 5% or more with a matching slope is a trend, and a move within 2% is sideways. No card states that rule, and it can disagree with the swing reading taught in rc-03. (2) Five live steps don't test their mission's topic: rc-02 has no breakout question, rc-05 no pattern, rc-06 no RSI, rc-07 no bands and rc-08 no MACD. Each one reuses a generic Market Fundamentals challenge. (3) Two cards teach by a single example and leave out the general rule: averaging, and "the mirror" for bearish engulfing.

Background used: Market Fundamentals already teaches the candle parts (mf-02: open, high, low, close, wicks, bullish and bearish), trends (mf-03: higher highs and higher lows, sideways as ceiling and floor), volume (mf-04), daily swing % (mf-05), timeframes (mf-06) and % gain (mf-11).

### rc-01-support-resistance — Support and resistance
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | choice | Repeated turn-downs at 110 = resistance | TAUGHT | c1. Chart checked: highs of 110 on candles 1, 3 and 5. |
| q2 | match | Definitions of support and resistance; more touches get more attention | TAUGHT | c1, c3 |
| q3 | choice | A level that held 3 times guarantees nothing | TAUGHT | c2 ("often, not always") and c3 |
| q4 | fill | Broken resistance can become support | TAUGHT | c4. The distractor "an all-time top" is never taught, which is fine for a distractor. |
| LIVE range-finder | live | Read the highest high and lowest low of 14 daily candles, then say whether the last close is near the top or the bottom | TAUGHT | High and low are taught in mf-02, levels in c1. Small gap: no card says "the top and bottom of a recent range act as resistance and support". The prompt states it in brackets. |
Cards to add/expand:
- c1: add "the highest high and lowest low of a recent stretch often mark the resistance and support people watch". That links the card to the live step.

### rc-02-breakouts — Breakouts and fakeouts
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | chart-pick | First candle that closes above 110 | TAUGHT | c1, c3 and mf-02 (close). Chart checked: candle 4 closes at 114; candle 3 only closes at 109. |
| q2 | choice | Wick to 113, close at 107, back inside = possible fakeout | TAUGHT | c2, c3. The prompt never names the level (110). The learner has to infer it from earlier highs of 109 and 110. Add "Resistance is 110" to the prompt. |
| q3 | fill | A full close beats a wick | TAUGHT | c3 |
| q4 | match | Breakout, fakeout, high volume | TAUGHT | c1, c2, c4 |
| LIVE range-finder | live | Same as rc-01 | TAUGHT | Off-goal: nothing about breakouts. The step only re-asks the high and the low. |
Cards to add/expand:
- None needed for the questions.
- Engineering note: the live step never tests a breakout. Retitle it as a recap, or add a "did any close leave the range?" question.

### rc-03-highs-lows — Higher highs, lower lows
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | choice | Rising peaks and dips = uptrend | TAUGHT | c2, mf-03. Chart checked. |
| q2 | chart-pick | First lower low | TAUGHT | c3. Chart checked: candle 5's low of 103 is below candle 4's 105. Note: this compares candle to candle, while c1 defines swing points. Fine for beginners, but say "each candle's low" in the prompt. |
| q3 | choice | Lower highs and lower lows = downtrend | TAUGHT | c2. The prompt gives the answer away; consider dropping the words "lower highs and lower lows" from it. |
| q4 | match | Mixed swings = unclear | TAUGHT | c4 |
| LIVE trend-spotter | live | Pick up, down or sideways for a hidden real coin | PARTIAL | The choice labels say "higher highs and higher lows", but the code scores by net change (5% or more, with a matching slope) and calls within 2% "sideways". No card states this rule, and a chart with rising swings but under 5% net change can be scored "sideways". |
Cards to add/expand:
- A card, or a line in the live intro: "Our quick test: over the whole chart, up or down 5% or more = a trend; within 2% = sideways."
- Or engineering: score `trend-spotter` by swing highs and lows so it matches this mission.

### rc-04-moving-averages — Moving averages
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | choice | Average of 5 closes = sum ÷ 5 = 104 | PARTIAL | c1 only says "add the last 7, divide by 7". The question has 5 closes. The general rule (divide by how many closes there are) is never stated. |
| q2 | order | Daily > 7-day > 30-day, from jumpiest to smoothest | TAUGHT | c2 |
| q3 | match | Above a rising average / below a falling one / crossing back and forth | TAUGHT | c3 |
| q4 | choice | An average lags and can't predict | TAUGHT | c4 |
| LIVE moving-average | live | Is the last close above or below the 7-day average; is the average rising or falling | TAUGHT | c1, c3 |
Cards to add/expand:
- c1: "An average = add the closes, divide by how many there are. A 7-day average uses the last 7."

### rc-05-candle-patterns — Candle patterns that matter
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | chart-pick | Doji = open ≈ close | TAUGHT | c1. Chart checked: candle 1 is 105 to 105.2. |
| q2 | chart-pick | Hammer: small body near the top, lower wick at least 2× the body | TAUGHT | c2. Chart checked: candle 4 has a 1-point body and an 8-point lower wick. |
| q3 | choice | A bullish body covering the previous bearish body = bullish engulfing | TAUGHT | c3. Chart checked: 101→108 covers 106→102. |
| q4 | fill | A pattern far from a level counts for little | TAUGHT | c4 |
| LIVE candle-reader | live | Bullish or bearish; tallest candle; majority | TAUGHT | Taught in mf-02. Off-goal: no doji, hammer or engulfing is asked. |
Cards to add/expand:
- None for the questions.
- Engineering note: the live step doesn't test patterns. Say so in the intro ("warm-up"), or add a pattern question when real data shows one.

### rc-06-rsi — RSI: overbought and oversold
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | fill | RSI runs from 0 to 100 | TAUGHT | c1 |
| q2 | match | Above 70, below 30, 14 periods | TAUGHT | c1, c2 |
| q3 | choice | Mostly gains = RSI over 70 | TAUGHT | c1, c2. Small gap: the chart has 7 candles while the card says 14 periods. Better to say "imagine 14 days like this". |
| q4 | choice | Below 30 alone is no reason to act | TAUGHT | c3, c4 |
| LIVE trend-spotter | live | Same as rc-03 | PARTIAL | Same hidden 5%/2% rule. Also off-goal: no RSI anywhere. The "Momentum behind the trend" title promises more than the step delivers. |
Cards to add/expand:
- Same trend-rule line as in rc-03, or swap in a live step that matches the mission.

### rc-07-bollinger — Bollinger Bands
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | choice | Bands are widest where the swings are big | TAUGHT | c2. Chart checked: calm on the left, wild on the right. |
| q2 | choice | A squeeze = price has been calm | TAUGHT | c2, c4. The distractors are predictions, which is good. |
| q3 | fill | The middle line is a moving average | TAUGHT | c1 ("an average with a band above and below"). Could say "middle line" outright. |
| q4 | match | Widen, squeeze, upper band | TAUGHT | c2, c3 |
| LIVE volatility-check | live | Which coin swings most; typical swing; widest day | TAUGHT | Taught in mf-05. It links to the bands only through the intro. |
Cards to add/expand:
- c1: "The middle line is the moving average."

### rc-08-macd — MACD basics
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | fill | 105 − 100 = +5 | TAUGHT | c2 |
| q2 | match | MACD line, signal line, bars, below zero | TAUGHT | c2, c3. "Below zero = fast under slow" follows from fast − slow. c2 words it as "recent prices under the longer average", so the learner has to make a small arithmetic step. |
| q3 | choice | A sideways market makes the crossings flip | TAUGHT | c4 |
| q4 | choice | Built from past averages, so it reacts late | TAUGHT | c4 |
| LIVE moving-average | live | Same as rc-04 | TAUGHT | Off-goal: titled "Fast vs slow", but only one 7-day average is used and nothing is compared. |
Cards to add/expand:
- c2: "Below zero means the fast average is under the slow one."
- Engineering note: retitle the live step, or add a 7-day vs 14-day comparison.

### rc-09-compare-coins — Comparing two coins
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | order | Subtract, divide by old, ×100 | TAUGHT | c2 |
| q2 | choice | 80→60 = −25% | TAUGHT | c2. Chart checked: open 80, last close 60. |
| q3 | fill | −50% then +50% = $75 | TAUGHT | c4 |
| q4 | choice | Last week's riser says only that | TAUGHT | c4 |
| LIVE percent-change | live | 7-day % bucket; what $100 became | TAUGHT | c2. The "Maths only, not advice" wording is good. |
Cards to add/expand:
- None.

### rc-10-chart-checklist — Chart checklist
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | order | Trend > levels > volume and timeframe | TAUGHT | c1–c3 |
| q2 | choice | A hammer inside lower highs and lows is still a downtrend | TAUGHT | c1, c4. Chart checked. |
| q3 | fill | Timeframes can disagree | TAUGHT | c3, mf-03 c4 |
| q4 | choice | Several signals that agree | TAUGHT | c4 |
| LIVE trend-spotter | live | Same as rc-03 | PARTIAL | Same hidden 5%/2% rule. |
Cards to add/expand:
- None beyond the trend-rule fix.

### rc-mastery — Reading Charts Mastery
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| mq1 | choice | Falls stopping at 100 = support | TAUGHT | rc-01. Chart checked: lows of 100 on candles 1, 3 and 4. |
| mq2 | chart-pick | Bearish engulfing | PARTIAL | rc-05 c3 only says "bearish engulfing is the mirror". The rule (a bearish body fully covers the previous bullish body) is never spelled out. Chart checked: candle 2 (109→103) covers 104→108. |
| mq3 | fill | A close above resistance on high volume = breakout, can still fail | TAUGHT | rc-02 |
| mq4 | choice | None of them predicts | TAUGHT | rc-04 c4, rc-06 c4, rc-07 c4, rc-08 c4 |
| mq5 | match | 20→25 = +25%; 400→440 = +10% | TAUGHT | rc-09 |
| LIVE range-finder | live | As rc-01 | TAUGHT | |
| LIVE moving-average | live | As rc-04 | TAUGHT | |
Cards to add/expand:
- rc-05 c3: write out the bearish engulfing rule: "a bearish (red) body fully covers the previous bullish (green) body".

Flags (wrong, ambiguous or advice):
- No trading advice found. Every indicator card says it describes the past.
- The `trend-spotter` scoring rule is out of step with how the world teaches trends (see rc-03).
- rc-04 c3 ("Above a rising average: uptrend") is a rule of thumb. It's fine because c4 says it lags.


## World 5: Risk and Strategy (`risk-strategy`)
Summary: 45 questions, 39 taught, 6 partial, 0 missing. Plus 10 live steps: all answerable (the skills come from Market Fundamentals and rc-09), but 5 are off-goal. Biggest themes:
- (1) Maths cards teach one worked example but not the rule. The questions change the numbers, and the example hides the step. Leverage: c3 shows only 10x × 10%. Stop %: c2 uses a $100 entry, so a $5 stop looks like "5%" without any division.
- (2) rs-02 mixes up position size (money put in) and amount at risk (planned loss). Every question computes the risk, not the position.
- (3) The live steps barely touch the mission topics. rs-04's market-pulse promises "did they move together?" but never asks it. rs-05's DCA step computes a lump sum. rs-03's leverage step has no leverage.

### rs-01-risk-reward — Risk vs reward
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | fill | Risk $20 : reward $60 = 1:3 | TAUGHT | c3 |
| q2 | choice | What can double can fall a lot | TAUGHT | c2 |
| q3 | choice | −50% needs +100% to recover | TAUGHT | c4 |
| q4 | match | Risk, reward, ratio = a plan, not a promise | TAUGHT | c1, c3 |
| LIVE volatility-check | live | Wildest coin; typical swing; widest day | TAUGHT | Taught in W3.m5 |
Cards to add/expand:
- c1 overstates: "Only risk can be set in advance." Stops can slip (rs-06 c4). Reword: "You can plan your risk. The reward is never known."

### rs-02-position-size — Position size
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | fill | $500 × 1% = $5 | TAUGHT | c3 |
| q2 | choice | $40 ÷ $2,000 = 2% | PARTIAL | c3 only shows the forward sum (total × %). Working backwards (share = amount ÷ total × 100) is never stated in this world. The closest is W3 mf-09 "50 of every 100 = 50%". |
| q3 | choice | Small share = one mistake does little damage | TAUGHT | c1, c4 |
| q4 | match | 10 × 2% losses leaves over 80%; 10 × 20% leaves about 11% | TAUGHT | c4. Maths checked: 0.98¹⁰ = 81.7%, 0.8¹⁰ = 10.7%. |
| LIVE percent-change | live | 7-day % bucket; $100 became… | TAUGHT | rc-09. Loosely on-goal. |
Cards to add/expand:
- c3: add the reverse: "$20 out of $1,000 = 20 ÷ 1,000 × 100 = 2%."
- c1/c3: separate the two ideas. "Position size = how much you put in. Risk = how much you'd lose if your exit hits. With a stop, a $200 position can risk only $20." Right now the mission is titled position size, but every question computes risk.

### rs-03-affordable-loss — Never more than you can lose
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | choice | Only money you could lose safely | TAUGHT | c1 |
| q2 | fill | $100 at 5x, −10% → lose $50 | PARTIAL | c3 gives only "10x and 10% = 100%". The rule (your % move = leverage × price % move, applied to your stake) is not stated. |
| q3 | choice | Borrowed $500 at zero: you still owe $500 | TAUGHT | c2 |
| q4 | match | Leverage, borrowed money, money you could lose | TAUGHT | c1–c3 |
| LIVE percent-change | live | As rs-02 | TAUGHT | Off-goal: no leverage question. The intro says "even with no leverage" but never shows the leveraged version. |
Cards to add/expand:
- c3: "Your move = leverage × price move. 5x and a 10% fall = 50% of your money: $100 becomes $50."

### rs-04-diversification — Diversification and its limits
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | choice | Diversification = spreading money | TAUGHT | c1 |
| q2 | match | Coins that move together act like one, etc. | TAUGHT | c2, c3 |
| q3 | choice | On bad days, most coins fall together | TAUGHT | c3 |
| q4 | fill | Reduces risk but never removes it | TAUGHT | c4 |
| LIVE market-pulse | live | SOL up or down and buyers or sellers; biggest 24h move; most traded | TAUGHT | Taught in W3.m1/m4. Off-goal: the intro promises "did they move the same way today?", but no question asks whether SOL, BTC and ETH moved the same way. |
Cards to add/expand:
- None for the questions.
- Engineering: add a "same direction today?" question to market-pulse, or reword the intro.

### rs-05-dca — Dollar-cost averaging
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | choice | DCA = same amount at regular times | TAUGHT | c1 |
| q2 | match | Amount ÷ price = units | TAUGHT | c2 |
| q3 | fill | $100 at $5 (20 units) + $100 at $20 (5 units) → $200 ÷ 25 = $8 | TAUGHT | c3 worked example. The rule "average price = total spent ÷ total units" is only implied. Stating it would help. |
| q4 | choice | DCA doesn't guarantee profit | TAUGHT | c4 |
| LIVE percent-change | live | As rs-02 | TAUGHT | Off-goal: "money put in a week ago" is a lump sum, not DCA. |
Cards to add/expand:
- c3: say the rule outright: "Average price = total spent ÷ total units."

### rs-06-stop-levels — Stop levels
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | order | Decide the exit > enter > exit at the stop | TAUGHT | c1, c2 |
| q2 | fill | $5 below a $50 entry = 10% | PARTIAL | c2's example uses a $100 entry, so "$5 = 5%" looks like dollars equal percent. The division (stop distance ÷ entry × 100) is never shown, and the "5%" distractor exploits exactly that. |
| q3 | choice | $30 ÷ $3 = 10 units | TAUGHT | c3 |
| q4 | match | Stop level, slippage, risk ÷ stop distance | TAUGHT | c2–c4 |
| LIVE volatility-check | live | As rs-01 | TAUGHT | W3.m5. The intro links stops to normal swings, but no card does. |
Cards to add/expand:
- c2: use a non-$100 example and show the division: "Enter $50, stop $45: $5 ÷ $50 = 10%."
- Optional: one line saying a stop placed inside a coin's normal daily swing gets hit often. This links the card to the live step.

### rs-07-fear-greed — Fear and greed
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | choice | FOMO | TAUGHT | c1 |
| q2 | match | FOMO, revenge trading, panic selling | TAUGHT | c1–c3 |
| q3 | fill | Panic selling acts on feelings | TAUGHT | c2 |
| q4 | order | Write plan > feel rush > pause > check written plan | PARTIAL | c4 stops at "Stop and wait". The final step, "check your written plan", is not on the card, and the order of pausing before checking is not stated. |
| LIVE percent-change | live | As rs-02 | TAUGHT | |
Cards to add/expand:
- c4: "Write your plan first. Feel a rush? Pause, then reread your written plan before doing anything."

### rs-08-paper-trading — Paper trading and journaling
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | choice | Pretend money, real prices | TAUGHT | c1 |
| q2 | fill | No real fear | TAUGHT | c2 ("doesn't scare you") |
| q3 | match | Paper trading, journal, review | TAUGHT | c1, c3, c4 |
| q4 | choice | Ignored stop 5× = a habit to fix | TAUGHT | c4 |
Cards to add/expand:
- None.

### rs-09-why-traders-lose — Why most traders lose
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | fill | $3 × 50 = $150 | TAUGHT | c1 |
| q2 | match | Overtrading, no rules, leverage | TAUGHT | c2, c3 |
| q3 | choice | NOT a reason: following a written plan | TAUGHT | c2–c3 |
| q4 | choice | $50 ÷ $500 = 10% | TAUGHT | c1 shows "$200 = 20% of $1,000" |
| LIVE volatility-check | live | As rs-01 | TAUGHT | |
Cards to add/expand:
- c4 "Studies often find most frequent traders lose money" is uncited. Keep it vague as it is, or cite a source in the notes.

### rs-10-your-rules — Building your own rules
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | order | Write calm > follow > review > adjust calm | TAUGHT | c1, c4 |
| q2 | choice | "Risk at most 1% per idea" is a clear rule | PARTIAL | The cards say rules should be written (c1) and list what they cover (c2). They never say a good rule is specific and checkable, which is what separates it from "Try to do well". |
| q3 | fill | Change rules only while calm | TAUGHT | c4 |
| q4 | choice | Never act on strangers' tips | TAUGHT | c3 |
Cards to add/expand:
- c1 or c2: "A good rule is specific: you can tell if you kept it. 'Risk at most 1%' is clear; 'do well' isn't."

### rs-mastery — Risk and Strategy Mastery
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| mq1 | fill | $3,000 × 1% = $30 | TAUGHT | rs-02 |
| mq2 | choice | $200 at 10x, −5% → −$100 | PARTIAL | Same gap as rs-03 q2: the general leverage rule is never stated. The only taught example is 10x × 10%. |
| mq3 | match | $90 ÷ $3 = 30; $90 ÷ $9 = 10; $180 ÷ 40 = $4.50 | TAUGHT | rs-05. Maths checked. |
| mq4 | choice | Eight coins still risky: they move together | TAUGHT | rs-04 |
| mq5 | choice | The urge for a bigger trade after a loss = revenge trading | TAUGHT | rs-07 |
| LIVE volatility-check | live | As rs-01 | TAUGHT | |
| LIVE market-pulse | live | As rs-04 | TAUGHT | Off-goal: again titled "did they move together?" but that is never asked. |
Cards to add/expand:
- Covered by the rs-03 c3 fix.

Flags (wrong, ambiguous or advice):
- rs-01 c1: "Only risk can be set in advance" overstates it (slippage).
- rs-02 c2 ("Careful traders often limit risk… 1% or 2%") and rs-10 q2 ("Risk at most 1% per idea") read close to a recommendation. They are framed as description and example, so they are acceptable. Keep the "often" and "example" wording and don't turn them into "you should".
- rs-02 concept muddle: the mission is called position size, but the cards and questions only compute the planned loss. Learners may think a 2% rule means a $20 position.
- The world assumes the player will trade ("every trade", "enter the trade"). There are no price predictions. Wording is fine.


## World 6: Solana and On-chain (`solana-onchain`)
Summary: 45 questions, 42 taught, 3 partial, 0 missing. Plus 11 live steps: 0 taught, 11 partial (answerable by reading the bars and tables, but they rest on untaught words). Biggest themes:
- (1) The live steps use words no card teaches: "liquid staking", "category", "peak / all-time high", "ticker", "rank", "contract address", pool "depth" and turnover, "trending pool" and pool age.
- (2) Two live steps don't match their mission. so-07 airdrops gets a ticker look-alike search. so-08 explorers gets trending-pool stats.
- (3) An order problem: so-02's live step compares the NFT category, which isn't taught until so-06.
- (4) A conflict with W2: ws-05 says "one address works across EVM networks" (wallet address), while so-04's live step says "each network has its own address" (token contract). No card explains that these are different addresses.
- (5) One answer is arguably wrong: so-01 q2 says staked SOL can be spent by "Only you", but delegated SOL is locked until you unstake.

### so-01-staking — SOL and staking
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | Validator, delegating, commission, unstaking | TAUGHT | c2–c4. c3 says "takes a commission" but never says it's a cut of the rewards. That is inferable. |
| q2 | choice | Delegated SOL: only you can spend it | TAUGHT | c3 "It stays yours". Accuracy flag: delegated SOL is locked while staked, so nobody, including you, can spend it until you unstake. Better: "Only you, after unstaking". |
| q3 | fill | Rewards change and are never guaranteed | TAUGHT | c4 |
| q4 | choice | Unstaking waits for the epoch to end (days) | TAUGHT | c4. Fact checked: a Solana epoch is about 2–3 days. |
| LIVE category-size (staking) | live | Liquid staking vs NFT category size; liquid staking's share of DeFi | PARTIAL | "Liquid staking" is never defined. "Category" and "category market cap" are never taught. That liquid staking counts inside DeFi is never stated. The bars make it answerable. |
Cards to add/expand:
- c3 or c4: "Staked SOL stays yours but is locked. You can't spend it until you unstake."
- New line: "Liquid staking: you stake SOL and get a token back that you can still use in DeFi. It's a big part of DeFi."
- One line on categories (could sit in so-02 or so-10): "CoinGecko groups coins into categories, like DeFi or NFTs. A category's market cap adds up its coins."

### so-02-defi — DeFi basics
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | fill | DeFi is run by smart contracts | TAUGHT | c1, c2; cb-06 |
| q2 | order | Collateral locked > falls too far > sold > loan repaid | PARTIAL | c3 stops at "it's sold". That the sale repays the loan (liquidation) is not stated. |
| q3 | choice | A bug drains an app: usually nobody refunds you | TAUGHT | c4 |
| q4 | choice | Audits aren't a guarantee | TAUGHT | c4 |
| LIVE category-size (defi) | live | DeFi vs stablecoins; DEXs vs NFTs | PARTIAL | "Category" is untaught. NFTs aren't taught until so-06 (order problem). Answerable from the bars. |
Cards to add/expand:
- c3: "If collateral falls too far, it's sold to repay the loan. That's called liquidation."
- The category line (see so-01). Move the NFT comparison to so-06, or change the focus pair.

### so-03-dex-pools — DEXs and liquidity pools
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | DEX, pool, liquidity provider | TAUGHT | c1–c3 |
| q2 | choice | Providers earn a share of swap fees | TAUGHT | c3 |
| q3 | order | Big swap into a small pool → balance shifts → price moves → slippage | TAUGHT | c2, c4 |
| q4 | choice | Impermanent loss = provider worse off than holding | PARTIAL | c3 only says "worse off". The comparison the answer needs ("than just holding the two tokens") is missing. |
| LIVE pool-check | live | Deepest SOL/USDC pool; which pool slips less; turnover (volume ÷ liquidity) | PARTIAL | Not taught: "depth/liquidity = money in the pool"; "the same pair has a separate pool on each DEX"; turnover = 24h volume ÷ pool size. "Deeper = less slippage" can be inferred from c4. |
Cards to add/expand:
- c3: "Impermanent loss: after a big price move, a provider can end up with less than if they'd just held both tokens."
- c4: "A pool's depth is the money in it. Deeper pools move less when you swap."
- New line: "SOL/USDC has its own pool on each DEX. Volume ÷ pool size shows how busy a pool is."

### so-04-tokens — Tokens on Solana
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | Mint address, SPL token, name and logo | TAUGHT | c1–c3 |
| q2 | choice | Two "USDC": check the mint | TAUGHT | c2, c4 |
| q3 | choice | Anyone can make a token | TAUGHT | c3 |
| q4 | fill | Copy… mint | TAUGHT | c2, c4 |
| LIVE token-address (usd-coin) | live | Each network has its own USDC address; a Solana address means the Solana network; spot a one-character look-alike | PARTIAL | Look-alikes and the Solana vs 0x formats are taught in W2 (ws-05). Not taught: a token has a different contract/mint address on each network. That clashes with ws-05 c2 "one address works across [EVM networks]", which is about wallet addresses. |
Cards to add/expand:
- c2: "On Solana the token's ID is its mint address. On other networks it's called a contract address. The same coin, like USDC, has a different one on each network. Your wallet address is a different thing."

### so-05-memecoins — Memecoins and their risks
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | Memecoin, price driver, most memecoins | TAUGHT | c1, c2, c4 |
| q2 | order | Rug pull: liquidity pulled → collapse → can't sell | TAUGHT | c3; ws-09 |
| q3 | choice | Most lose almost all value | TAUGHT | c4 |
| q4 | choice | You hear about winners because losers go quiet | TAUGHT | c2 |
| LIVE hype-check (solana-meme-coins) | live | How far below its peak; how many >75% below peak; biggest 7-day swing | PARTIAL | "Peak / all-time high" and "% below the peak" are never taught, in this world or earlier. The 7-day swing is taught (rc-09). |
Cards to add/expand:
- c4: "A coin's peak is its all-time high. '80% below its peak' means $1 became 20 cents."

### so-06-nfts — NFTs
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | NFT unique, SOL identical, picture stored elsewhere | TAUGHT | c1, c2 |
| q2 | fill | You own the token, not the copyright | TAUGHT | c2 |
| q3 | choice | Check the verified creator address | TAUGHT | c3 |
| q4 | choice | Resell only for what buyers pay | TAUGHT | c4 |
| LIVE category-size (nft) | live | NFT vs meme category; NFT vs DEX | PARTIAL | "Category" is untaught (see so-01). Answerable from the bars. |
Cards to add/expand:
- Category line, if not added earlier.

### so-07-airdrops — Airdrops and airdrop scams
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | order | Strange token → claim link → sign → drained | TAUGHT | c2, c3 |
| q2 | choice | Unclear signature: reject | TAUGHT | c4 |
| q3 | fill | One malicious signature can drain | TAUGHT | c3 |
| q4 | choice | A site asks for your seed phrase: close it | TAUGHT | c4; ws-03 |
| LIVE ticker-check (bonk) | live | How many coins share the ticker; which is the real, biggest one (by rank); match contract address, ticker and unasked DM | PARTIAL | "Ticker", "market cap rank" and "contract address" are never defined on any card (the table note explains rank). Off-goal: BONK being a famous airdrop token is never mentioned. The step tests look-alikes, not airdrops. |
Cards to add/expand:
- c2 or c3: "Scam airdrops often copy a famous token's ticker (its short name, like BONK). Many coins can share a ticker; only the mint (contract) address proves which is real."
- The live intro should say why BONK: it was a well-known Solana airdrop.

### so-08-onchain — Reading on-chain activity
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | fill | Block explorer | TAUGHT | c1; ws-05 c4 |
| q2 | choice | Few holders: one sale can move the price | TAUGHT | c3 |
| q3 | choice | A whale moves: only a transfer is certain | TAUGHT | c4 |
| q4 | match | Explorer, whale, seed phrase = never on-chain | PARTIAL | No card says the seed phrase is never on the chain. ws-10 says only "Seed stays offline". |
| LIVE onchain-activity | live | How many trending pools are under 30 days old; busiest pool by trades; more buys or sells | PARTIAL | Off-goal for an explorer mission. "Trending pool", "pool age" and "trades counted, not money" are never taught. Answerable from the bars. |
Cards to add/expand:
- c1: "Explorers show transactions, never your seed phrase or keys. Those are never on the chain."
- A line linking the live step: "On-chain data also shows each pool's age, trade count, and buys vs sells. New and trending usually means no track record."

### so-09-ai-agents — AI agents and crypto
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | fill | API | TAUGHT | c2 |
| q2 | choice | Refuse to give the seed phrase | TAUGHT | c3 |
| q3 | match | Seed phrase, separate wallet, spending limits, guaranteed profit | TAUGHT | c3, c4 |
| q4 | choice | "3% daily guaranteed" = scam sign | TAUGHT | c4; ws-09 |
Cards to add/expand:
- None.

### so-10-ecosystem — The Solana ecosystem map
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| q1 | match | Phantom, Jupiter, USDC | TAUGHT | c1–c3 |
| q2 | fill | An aggregator searches pools | TAUGHT | c2 |
| q3 | choice | Stablecoins aim for $1 | TAUGHT | c3; cb-08 |
| q4 | choice | Check the app is real and read approvals | TAUGHT | c1, c4 |
| LIVE category-size (ecosystem) | live | Stablecoins vs DeFi; memes vs DEXs; Solana memes' share of all memes | PARTIAL | "Category" is untaught. Share-of is answerable from the bars. |
Cards to add/expand:
- A natural home for the category line: "CoinGecko sorts coins into categories (DeFi, NFTs, memes, stablecoins). Comparing their market caps shows where the money sits."

### so-mastery — Solana and On-chain Mastery
| Q | Type | Needs | Verdict | What's missing |
|---|---|---|---|---|
| mq1 | choice | Unstaking waits for the epoch | TAUGHT | so-01 |
| mq2 | match | Slippage, rug pull, airdrop, validator | TAUGHT | so-03, so-05, so-07, so-01 |
| mq3 | fill | Check the mint address | TAUGHT | so-04. The prompt "To find the real one" has no subject. Say "Two tokens named USDC. To find the real one…" |
| mq4 | choice | Reject a surprise token's signing request | TAUGHT | so-07 |
| mq5 | choice | Small separate wallet with limits | TAUGHT | so-09 |
| LIVE hype-check | live | As so-05 | PARTIAL | Peak / all-time high is untaught |
| LIVE category-size (defi) | live | As so-02 | PARTIAL | Category is untaught |
Cards to add/expand:
- Covered by the fixes above.

Flags (wrong, ambiguous or advice):
- so-01 q2: the "Only you" answer ignores that staked SOL is locked until unstaked.
- so-04 live vs ws-05 c2: the meaning of "address" changes (wallet vs token contract) without explanation.
- so-03 c4 "your setting caps it": correct (slippage tolerance), but "setting" is never named. Say "your slippage setting".
- so-05 hype-check explain text: "Buying at peak hype can mean a long way down." This describes risk, not advice. OK.
- No price predictions found. so-05 c4 "This is risk, not a tip" is good practice.


