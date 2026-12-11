# Soltopia curriculum: coverage gaps against major crypto education sources

Done 2026-12-11. Compared against `docs/curriculum/CURRICULUM_MAP.md`, `content/campaign/glossary.json` (198 terms) and the card titles in `content/campaign/worlds/*/missions/*.json`. No repo file was changed.

## What I actually read

| Source | Page | What I got |
|---|---|---|
| Binance Academy | https://www.binance.com/en/academy/articles | Topic filters (Crypto Basics, Blockchain, Cryptography, Wallets, Security, DeFi, NFTs, Stablecoins, Economics, Trading, Technical Analysis, Regulation, Meme Coins, AI, Personal Finance...) and levels (Beginner / Intermediate / Advanced) |
| Binance Academy | https://www.binance.com/en/academy/glossary | Glossary term names (used as the main topic list) |
| Binance Academy | https://www.binance.com/en/academy/courses | Course list (Beginner Track, Intermediate Track, Crypto Risk Management, Crypto Taxation, On-Chain Analysis for Beginners...) |
| Binance Academy | https://www.binance.com/pl/academy/track/beginner-track and https://www.binance.com/ro/academy/track/intermediate-track | Course names only (Blockchain Fundamentals, Crypto Fundamentals, Decentralization, Web3 and Metaverse, Trading Basics, Trading and Investing Strategies; Deep Dives on Blockchain, Crypto, DApps, DeFi, NFTs, Trading). Lesson titles not shown. |
| Coin Bureau | https://www.coinbureau.com/education/ | Categories and recent guide titles |
| Coin Bureau | https://coinbureau.com/cryptocurrency-beginners-guide/ | Section headings of its beginner guide (buy first crypto, exchange vs self-custody, send exchange-to-wallet, wrong network, sell and withdraw to fiat, what to do if compromised, taxes...) |
| Princeton "Bitcoin and Cryptocurrency Technologies" (Coursera) | https://www.coursera.org/learn/cryptocurrency | Full 11-module syllabus |
| Coinbase Learn | coinbase.com/learn/* returned HTTP 403 to the fetcher | **Not read directly.** Topics taken only from web-search result titles/snippets: crypto basics (blockchain, stablecoins, crypto taxes, Bitcoin myths, whales, mining, earning interest / borrowing against collateral, PoW vs PoS, Layer 2s, RWA, Web3), tips and tutorials (use a wallet, send crypto, DCA, ROI, reading candlesticks, NFTs, DeFi), Wallet learn hub (setup, private keys, recovery phrases, DEXs, NFT scams). Treat Coinbase rows as lower confidence. |

No other beginner course syllabus was added (Binance's tracks list course names only).

Legend: **B** = Binance Academy, **CB** = Coin Bureau, **CL** = Coinbase Learn (from search snippets), **P** = Princeton/Coursera.
"In Soltopia?" uses mission ids. Priority: **high** = a beginner needs it to stay safe or to follow the rest; **medium**; **low** = niche or more advanced.

---

## World 1: Crypto Basics

| Topic | Taught by | In Soltopia? | Suggested home | Priority |
|---|---|---|---|---|
| Money, cryptography, double spend, hashes, signatures | P, B, CB | yes: cb-01, cb-02, cb-03, ws-02 | — | — |
| Blockchain, blocks, nodes, consensus, decentralisation | P, B, CB, CL | yes: cb-03, cb-04 | — | — |
| Proof of work vs proof of stake (side-by-side comparison) | P, B, CL, CB | partly: mining in cb-05, PoS term in so-01, never compared | W1 cb-04 or cb-05: new card "How do networks agree: work or stake?" | high |
| Fiat money (word) and how crypto differs from bank money | B, CB | partly: cb-01 covers money/banks, "fiat" never named | W1 cb-01: one card "What is fiat money?" | medium |
| Inflation and why fixed supply is a selling point | B (Economics), CB | partly: cb-05 fixed supply, halving; inflation never taught | W1 cb-05: card "What is inflation, and why does a supply cap matter?" | medium |
| Token emissions / inflationary vs deflationary supply (burns) | B | partly: "burned" in ws-06 fees, halving in cb-05 | W1 cb-09: card "Can supply grow or shrink?" | medium |
| Layer 1 vs Layer 2, rollups, scaling | B, CL, P (sidechains) | no | W1 cb-06 (Ethereum): new card "What is a Layer 2?"; recap in ws-05-real-wallets (Base/Arbitrum are L2s) | high |
| Blockchain trilemma (speed vs security vs decentralisation) | B, P | no | W1 cb-07 (Solana): card "Why can't every chain be fast, cheap and decentralised?" | medium |
| Forks (hard / soft fork, chain splits) | B, P | no | W1 cb-05: card "What is a fork?" | low |
| 51% attack / why consensus can fail | P, B | no | W1 cb-04: card "What is a 51% attack?" | low |
| Mining energy use and mining pools | P, CL | no | W1 cb-05: card "Why does mining use so much energy?" | low |
| Mempool, confirmations and finality | B, P | partly: transactions and explorers in cb-03, "sends are final" in ws-05-sending | W1 cb-03: card "What is a confirmation?" | medium |
| Oracles (getting real-world data on-chain) | B, P | no | W1 cb-06 card or W6 so-02 card "What is an oracle?" | medium |
| Altcoins and their history / lifecycle | P, CB | yes: altcoin in mf-09, rs-04 | — | — |
| Types of crypto: coins, tokens, stablecoins, memecoins | CB, B | yes: cb-08, so-05 | — | — |
| Stablecoin types: fiat-backed vs crypto-backed vs algorithmic | B, CB | partly: cb-08 teaches reserves and depeg, not the types | W1 cb-08: card "Are all stablecoins backed the same way?" | high |
| Tokenomics (supply, allocation, vesting, unlocks) | B, CB | partly: max/circulating supply, FDV (mf-10), mint authority (so-04); vesting/unlocks no | W3 mf-10 card "What is a token unlock?" or new W1 mission cb-11 "Tokenomics" | high |
| Utility vs governance tokens | B | no | W1 cb-08: card "What can a token do?" | medium |
| Web3 (what it means) | B (Beginner Track), CL | no | W1 cb-06: card "What is Web3?" | medium |
| DAOs and on-chain governance | B, P (who's in charge) | no | W6 so-10: card "What is a DAO?" | low |
| Real-world assets (tokenised stocks, bonds) | B, CL | no | W6 so-10: card "What are tokenised real-world assets?" | low |
| Privacy: pseudonymous vs anonymous, de-anonymising | P, B | partly: cb-10 "Is crypto anonymous?" | — (enough for beginners) | low |
| CBDCs vs crypto | B (Economics) | no | W1 cb-10: card "Is a central bank coin crypto?" | low |
| Bitcoin ETFs / crypto exposure without holding coins | B, CB ("choose how you want exposure") | no | Doesn't fit well; W3 mf-09 card "What is a crypto ETF?" | low |
| Bull market, bear market, crypto winter, cycles | B, CB | partly: bullish/bearish candles in mf-02; market phases never named | W3 mf-09: card "What are bull and bear markets?" | medium |

## World 2: Wallets and Safety

| Topic | Taught by | In Soltopia? | Suggested home | Priority |
|---|---|---|---|---|
| Wallet, keys, seed phrase, custody, hot/cold, hardware | P, B, CB, CL | yes: ws-01 to ws-04 | — | — |
| Fake wallet apps, phishing, fake support, giveaways, approvals, address poisoning | B, CB, CL | yes: ws-05-real-wallets, ws-08, ws-05-sending | — | — |
| How to buy your first crypto (fiat on-ramp: card, bank, P2P) | CB, CL, B | partly: CEX and KYC in ws-07; buying flow never shown | W2 ws-07: new card "How does money get in? The on-ramp" | high |
| How to sell and withdraw to your bank (off-ramp) | CB | no | W2 ws-07: card "How does money get out? The off-ramp" | high |
| Moving coins from an exchange to your own wallet (withdrawal flow) | CB, CL | partly: send checks in ws-05-sending, withdrawal fee in ws-06 | W2 ws-05-sending: card "Example: exchange to wallet, step by step" | medium |
| Deposit memo / tag required by exchanges | B, CB (wrong-address losses) | no | W2 ws-05-sending: card "What is a memo or tag?" | medium |
| What to do if your wallet or account is compromised (move funds, revoke, report) | CB, B | no | W2 ws-10: new card "Hacked? What to do first" | high |
| Revoking token approvals | B, CB | partly: approvals taught in ws-08, revoking never | W2 ws-08 (or ws-10): card "How do you revoke an approval?" | high |
| Account security basics: strong unique passwords, password manager, email security | B (Security), CB | partly: 2FA (ws-10), SIM swap glossary term | W2 ws-10: card "How do you lock down the exchange account?" | high |
| Authenticator app vs SMS 2FA | B | partly: 2FA and SIM swap known | W2 ws-10 card above | medium |
| Recovery scams ("we can get your coins back") | B, CB | no | W2 ws-08: card "What is a recovery scam?" | high |
| Romance / "pig butchering" investment scams and fake trading platforms | B, CB | partly: Ponzi (ws-09), DM hype (ws-08) | W2 ws-09: card "What is a fake investment platform?" | high |
| Impersonation of celebrities / deepfake videos | B | partly: giveaway scams (ws-08) | W2 ws-08: one line in the giveaway card | medium |
| Fake "trading bot" / signal groups / copy-trading scams | CB (copy-trading guides), B | partly: so-09 fake AI trading bot | W2 ws-09: one line; teaching *which* signals to follow is out of scope | medium |
| Exchange failures and proof of reserves | CB, B | partly: ws-04 trust risk (hack, bust, freeze) | W2 ws-04: card "What is proof of reserves?" | medium |
| Burner / separate wallet for risky apps | B | partly: so-09 small separate agent wallet | W2 ws-10 "split hot and cold" card: add the burner idea | medium |
| Multisig wallets | P (splitting and sharing keys), B | no | W2 ws-04: card "What is multisig?" | low |
| Paper wallet, seed passphrase (25th word) | B, P | no | W2 ws-03: card "What is a passphrase?" | low |
| Inheritance: what happens to your crypto if you die | CB | no | W2 ws-03 or ws-10: one card | low |
| DYOR: how to check a project before you touch it (team, docs, audits, contract, socials) | B, CB | partly: token address checks (ws-08, so-04), audits (so-02), top holders (so-08); no single checklist | W2 ws-10 or W6 so-10: new card "How do you check a project?" (facts to look up, never a buy verdict) | high |

## World 3: Market Fundamentals

| Topic | Taught by | In Soltopia? | Suggested home | Priority |
|---|---|---|---|---|
| Supply/demand, price, volume, volatility, market cap, liquidity, dominance, order book, spread, slippage | B, CB | yes: mf-01 to mf-09 | — | — |
| Market order vs limit order | B (Trading Basics), CL | partly: "What is an order?" (mf-01), stop-loss order (rs-06) | W3 mf-08: card "Market order or limit order?" | high |
| Maker vs taker fees | B | partly: fees in mf-11, rs-09 | W3 mf-11: card "Why do exchanges charge two fee rates?" | low |
| Spot vs derivatives (futures, perpetuals, funding rates) | B | partly: leverage, margin, liquidation in rs-03 | W5 rs-03: card "What is a perpetual future?" (what it is and why it is risky) | medium |
| Market makers | CB, B | no | W3 mf-08: card "Who fills the order book?" | low |
| ROI / return on investment | CL, B | partly: % gain and profit in mf-11 | W3 mf-11: name "ROI" in the % gain card | low |
| Fundamental analysis vs technical analysis (what each looks at) | B, CB | partly: TA defined in rc-01; FA never named | W3 mf-10: card "What is fundamental analysis?" | medium |
| Macro: interest rates, inflation data and why they move crypto | B (Economics: CPI, Fed) | no | W3 mf-09: card "Why does the wider economy move crypto?" (as cause, not forecast) | low |
| Whales and their effect on thin markets | CL, B | yes: so-08 whales | — | — |
| Crypto Fear and Greed Index | B | partly: emotions in rs-07, index never shown | W5 rs-07: card "What is a fear and greed index?" (reading it, not trading on it) | low |
| Listing and delisting on exchanges | B | no | W2 ws-07: card "What does delisting mean?" | low |

## World 4: Reading Charts

| Topic | Taught by | In Soltopia? | Suggested home | Priority |
|---|---|---|---|---|
| Candles, support/resistance, trends, MA, RSI, Bollinger, MACD, patterns, confluence | B, CL | yes: rc-01 to rc-10 | — | — |
| Chart patterns (bull flag, bear flag, head and shoulders, triangles) | B | no | W4 rc-05: one card "What are chart patterns?" with limits; low because rc already covers enough | low |
| Log vs linear price scale | B | no | W4 rc-09: card "Why do long charts use a log scale?" | low |
| Price action (reading price without indicators) | B | partly: rc-01 to rc-03 do this, term not named | — | low |
| **Out of scope:** using patterns or indicators as entry/exit signals, price targets, "what happens next" | B, CB (trading strategies) | not taught, by design | Keep out: the game never forecasts or signals | n/a |

## World 5: Risk and Strategy

| Topic | Taught by | In Soltopia? | Suggested home | Priority |
|---|---|---|---|---|
| Risk/reward, sizing, leverage, diversification, DCA, stops, emotions, journal, rules | B (Risk Management course), CB, CL (DCA) | yes: rs-01 to rs-10 | — | — |
| Crypto taxes exist (selling, swapping and spending can be taxable; keep records) | B (Crypto Taxation course), CB, CL | partly: cost basis glossary term (mf-11); taxes never mentioned | W5 rs-08 or rs-10: card "Do trades have tax consequences?" (general awareness, "check your country's rules", no tax advice) | high |
| Regulation and that rules differ by country | P, B | no | W5 rs-10 or W2 ws-07: card "Who regulates crypto?" | medium |
| Compound interest, APR vs APY | B, CL (earning interest) | no | W6 so-01 (staking rewards): card "APR or APY?" | medium |
| Investing vs trading (time horizon) | B (Trading and Investing Strategies), CB | partly: rs-05 DCA vs lump sum | W5 rs-01: card "Investing or trading: what's the difference?" | medium |
| HODL, FUD, FOMO and other slang | B | partly: FOMO, FUD taught; HODL no | W5 rs-07: one line | low |
| **Out of scope:** "which coin to buy", portfolio allocation percentages for the player, "best time to buy", trading strategies that promise returns, copy-trading picks | B, CB | not taught, by design | Keep out (financial advice) | n/a |

## World 6: Solana and On-chain

| Topic | Taught by | In Soltopia? | Suggested home | Priority |
|---|---|---|---|---|
| Staking, DeFi, DEX pools, tokens, memecoins, NFTs, airdrops, explorers, AI agents | B, CB, CL | yes: so-01 to so-10 | — | — |
| Bridges and cross-chain transfers (and bridge hack risk) | B, CB | no | W6 so-04 (one coin, many token addresses): new card "What is a bridge?"; or new mission | high |
| Wrapped tokens (wBTC, wSOL, wETH) | B | no | W6 so-04: card "What is a wrapped token?" | medium |
| Yield farming and why very high APY is a warning sign | B, CL | partly: LPs and impermanent loss in so-03 | W6 so-03: card "What is yield farming?" | medium |
| Liquid staking risks and restaking | B | partly: liquid staking in so-01 | W6 so-01: line on depeg risk of liquid staking tokens | low |
| Lending platforms run by companies (CeFi) vs DeFi lending | CL, CB | partly: DeFi lending in so-02, custody risk in ws-04 | W6 so-02: card "Who holds the money when you 'earn interest'?" | medium |
| Smart-contract exploits (common attack types) | CB, B | partly: so-02 bugs and audits | — (enough for beginners) | low |
| MEV and sandwich attacks (why slippage tolerance matters) | B | partly: slippage tolerance in so-03 | W6 so-03: card "What is a sandwich attack?" | medium |
| Oracles | B, P | no | see W1 row (or so-02) | medium |
| NFT standards (ERC-721 vs SPL / Metaplex) | B | partly: so-06 NFTs | — | low |
| On-chain analysis basics | B (On-Chain Analysis course) | yes: so-08 | — | — |
| Solana-specific: account rent, transaction failure and retries | — (Solana docs, not the surveyed sources) | partly: failed tx fee in ws-06 | — | low |

## Doesn't fit any world

| Topic | Taught by | In Soltopia? | Suggested home | Priority |
|---|---|---|---|---|
| Web3 and the metaverse | B (Beginner Track course) | no | W1 cb-06 card for Web3; metaverse can be skipped | low |
| Crypto in payments / everyday use (merchants, remittances) | CB, P | partly: so-10 payment apps | — | low |
| Bitcoin scripting, Bitcoin as a platform, randomness, prediction markets | P | no | Skip: beyond beginner scope | low |
| Mixing / Tor / Silk Road history | P | no | Skip; one line already in cb-10 myths | low |
| AML rules (why exchanges check ID) | P, B | partly: KYC in ws-07 | — | low |
| Quantum computing risk to crypto | B | no | Skip for beginners | low |
| Stocks, bonds, TradFi products | B | no | Out of the game's theme | low |
| **Out of scope everywhere:** price predictions, "will X reach $Y", trading signals, specific buy/sell calls, picking exchanges or coins for the player | B, CB news/analysis | not taught, by design | Keep out. Teach checking criteria (facts) only, never a verdict | n/a |

---

## Top gaps, in priority order

1. Buying and cashing out: fiat on-ramp and off-ramp (W2 ws-07, 2 cards)
2. Hacked? First steps after a compromise (W2 ws-10, new card)
3. Revoking token approvals (W2 ws-08 or ws-10, new card)
4. Recovery scams, plus fake investment platforms and "pig butchering" (W2 ws-08 / ws-09, 2 cards)
5. Account security: unique passwords, password manager, authenticator app rather than SMS (W2 ws-10, card)
6. Proof of work vs proof of stake, side by side (W1 cb-04/cb-05, card)
7. Layer 2s, rollups and scaling (W1 cb-06, card; link from ws-05-real-wallets)
8. Bridges and wrapped tokens (W6 so-04, card or a new mission)
9. Market order vs limit order (W3 mf-08, card)
10. Tokenomics: vesting and token unlocks, plus stablecoin types and crypto taxes awareness as close runners-up (W3 mf-10 / W1 cb-08 / W5 rs-10)

Also high: a neutral "how do you check a project" (DYOR) fact checklist (W2 ws-10 or W6 so-10).
