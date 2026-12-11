# Lessons report: a total beginner goes through Soltopia

2026-12-11, branch `lessons-depth`. Nothing in the game has changed yet. This report is for the owner to adjust before any rewrite.

Files behind it:
- [AUDIT.md](AUDIT.md): every question in all 68 missions, checked against the cards.
- [CURRICULUM_MAP.md](CURRICULUM_MAP.md): goal, key concepts and build order for every mission.
- [drafts/world1_cards.json](drafts/world1_cards.json): a full draft of new World 1 cards (63 cards). It's a draft and isn't in the game yet.

## Short answer: is this a good way to teach?

**The format is good. The lessons are too thin.** Learn, then practise, then real data, with a roast after every answer, is the right shape. But every card is one sentence of about 15–20 words. As a beginner I could answer almost every question by matching words, without understanding anything. That is why it feels vague.

## How it feels as a total beginner

I played it as someone who has never touched crypto.

- **Each card is a big picture and two lines of text.** I tap "Got it" four times in about 20 seconds, and I've learned four labels, not four ideas.
- **I'm never told why.** "Validators check the work." What work? Why would a stranger's computer do it? "Mining: computers competing to add the next block." Competing how? Why does that make it safe? "Change an old block: later links break." Why do they break?
- **The real-data step asks things nobody taught me.** In mission 2 it asks "0.01 BTC = ?" and to rank coins by market cap. Market cap is taught in mission 9. In the Solana mission it asks "Tap the most traded" and "biggest move, up or down". Volume and % change aren't taught until World 3.
- **No examples from real life.** Only one card in World 1 has a worked example. None has an everyday comparison ("like a vending machine", "like a group chat where everyone keeps a copy").
- **Questions test memory, not use.** "Who launched Bitcoin?" is trivia. "Your friend says a $0.001 coin is cheaper than Bitcoin, so it will grow more. What's wrong?" tests understanding.
- **Some rules are hidden.** The trend question grades by "5% or more = trend", but I only see that rule after I answer. One question asks which exchange is oldest and shows no years.

## Your questions

### 1. What is missing?

1. **Depth on every card**: the why, an example, and why it matters to me.
2. **Ideas used before they're taught**, mostly in the real-data steps: market cap, % change, volume, the $1 peg, token address vs wallet address, all-time high, memecoins, support and resistance. Full list in the map.
3. **Scenario questions**: at least one per mission where I apply the idea to a situation.
4. **A recap at the end of each mission**: three lines, "what you now know".
5. **A way to look back**: while I answer, I can't reopen the card I just read.
6. **Real-data steps on topic**: about 12 of them test something other than their mission (for example rc-06 RSI has no RSI question, and rs-04 promises "did they move together?" but never asks it).
7. **A few facts to fix**: fees are partly burned, not all paid to validators. Staked SOL is locked until you unstake. Volume is money traded, not the number of traders. A wallet address is not a token's address.

### 2. Are the explanations in-depth enough?

**No.** Each card is 15–20 words and gives one fact. The draft gives each card 50–65 words: one idea, a plain explanation, an everyday example and a "Why it matters" line. World 1 goes from 41 cards to 63. That's about 6 cards per mission instead of 4, and around 3 minutes of reading per mission instead of 30 seconds.

Here is one mission, old against new:

**cb-02 "What is cryptocurrency?"**

| Old card (now in the game) | New card (draft) |
|---|---|
| **Digital money, no bank.** Crypto is digital money sent online. A network of computers keeps the record, not a bank. | **Digital money with no bank.** Cryptocurrency, or crypto, is digital money you send over the internet. Instead of a bank keeping the record, a network of computers keeps it, and they all check each other. Think of a group chat where everyone keeps a copy of who paid whom. *Why it matters:* you don't need a bank's permission to send it, and no single company owns the record. |
| **Why 'crypto'.** From cryptography: maths that locks things for the right person. It proves a payment is yours. | **Why it's called 'crypto'.** The name comes from cryptography: maths that locks information so only the right person can open or sign it. You sign each payment with a secret key, and anyone can check the signature without ever seeing the key. Like a wax seal only you can make. *Why it matters:* cryptography proves a payment really came from the owner. |
| *(none)* | **Solving the copy problem.** Digital things are easy to copy: you can send one photo a thousand times. Money can't work like that, or you could spend the same coin twice. Crypto fixes this: the network checks every payment against the shared record and rejects any coin that's already been spent. *Why it matters:* this is what lets digital money work with no bank checking. |
| **Thousands of them.** Bitcoin came first, in 2009. Now there are thousands: big ones like Ethereum and Solana, tiny experiments. | **Bitcoin came first.** The first cryptocurrency was Bitcoin, launched in 2009. Today there are thousands. A few are huge, like Bitcoin, Ethereum and Solana. Many are small experiments, and many have already failed. *Why it matters:* "crypto" isn't one thing. Each coin has its own network, rules and risks, so you judge them one by one. |
| **Prices move a lot.** Buyers and sellers set the price nonstop. It can rise or fall fast. Nobody promises its value. | **Who sets the price.** Nobody fixes a crypto's price. It's whatever buyers and sellers agree on, trade after trade, and crypto markets never close, not even at night. More eager buyers push the price up; more eager sellers push it down. *Why it matters:* no creator, company or website can promise what a coin will be worth. |
| *(none)* | **You can buy a slice.** You don't have to buy a whole coin. If one coin costs $100 (example), then 0.01 of a coin costs $1: just divide the price by 100. *Why it matters:* you'll use this maths in the real-data challenge. |
| *(none)* | **How big is a coin? Market cap.** Price × the number of coins out there. A coin at $10 with 1 million coins (example) has a $10 million market cap. *Why it matters:* the biggest coin isn't always the one with the highest price. |

The last two new cards exist because the real-data step tests them.

### 3. Could there be more life examples?

**Yes, and the island is the best source.** Right now examples are rare and generic. Soltopia already has a cast with jobs, so the examples can come from them:
- **Ali the fisherman**: barter (fish for shoes), supply and demand (a big catch means a lower price).
- **Ellie the artist**: selling a painting for SOL, a price tag measuring worth, a smart contract that pays her every time the art is resold.
- **Bernie the lifeguard**: safety as habits, like checking the flags before swimming, and checking an address before sending.
- **Kim the architect**: a chart is a blueprint of what already happened.
- **Paul the chess master**: risk as planning your move before you make it.

The draft uses everyday examples (group chat, vending machine, wax seal, taxi surge pricing). If you like the idea, ChatGPT or I can retell them as island scenes in each mentor's voice.

### 4. Would we benefit from CoinGecko sharing live charts?

**Yes, but in the lessons, not only in the tests.** The game already draws real CoinGecko data: candles, bars, price lines and donuts, but only in the final real-data step. A beginner meets the real thing only while being tested on it.

Suggestion: a **"look at the real thing" card**, a learn card showing a live chart with a note. For example: "This is SOL's real last 7 days. See the long red candle? That's a big drop in one day." It would carry the "Data powered by CoinGecko" label and the fetch time.

- I'd draw these charts ourselves from the CoinGecko API, as we do now, rather than embed CoinGecko's own chart widget. A widget wouldn't match our style, we couldn't highlight a candle or add notes, and it loads an outside script.
- This needs a small engineering job: a new card type that shows real data. Rules stay the same: real data only from CoinGecko, made-up charts labelled "Illustration", and the note never predicts.

### 5. Should players be able to draw lines on charts, like in real life?

**Yes, for Worlds 3 and 4.** Drawing support, resistance and trend lines is what people really do on a chart, and tapping a candle doesn't teach it.

- **New exercise "draw the line"**: the player drags a line onto a real CoinGecko chart, for example "Drag the line to where price kept stopping (resistance)." The game checks it against the level it works out from the data, with some leeway, and shows the right zone afterwards.
- Start with flat lines (support, resistance, range top and bottom). Add slanted trend lines, with two drag points, later.
- It works with a finger on a phone. It reads the past and makes no prediction, so it stays inside the no-advice rule.
- Effort: one new component, plus checking and tests. It doesn't touch the existing missions.

## What I suggest next

1. **You decide on the card style**, using the cb-02 table above. Is about 60 words the right length? Keep "Why it matters"? Generic examples or island examples?
2. Then I put the World 1 draft into the game, add one scenario question per mission, and fix the real-data gaps in World 1. You check it in the app.
3. Then Worlds 2–6 one at a time, using the audit's list of facts each mission must teach.
4. Engineering, as separate jobs if you want them: the "real chart" learn card, the "draw the line" exercise, and fixing the hidden trend rule and the exchange question.

**Two things to know:**
- Longer cards need room. On a phone, a 60-word card plus the big picture won't fit without scrolling. Either the picture gets smaller on learn cards, or "Why it matters" moves to its own styled line. That's a small UI change for the UI session.
- New cards need pictures. The code-drawn card art (on the UI branch) has a test that every card has a hand-picked picture, with no picture type used more than twice per world. The 22 new World 1 cards would need mapping there.
