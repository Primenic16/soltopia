# Soltopia content format (for ChatGPT and content authors)

All campaign content is plain JSON in `content/campaign/`. The app has **no code per mission**: add or edit files, run the check, and the new missions appear on the map with unlocks, rewards and progress handled automatically.

```
content/campaign/
  campaign.json                      ← worlds, in play order
  worlds/<world-id>/
    world.json                       ← world title, blurb, mission order, mastery
    missions/<mission-id>.json       ← one file per mission (story or mastery)
```

Target campaign: 6 worlds × 10 story missions + 1 mastery challenge each (66 missions). Nothing in the code limits these numbers.

## campaign.json

```json
{ "version": 1, "title": "The Lost Atlas", "worlds": ["crypto-basics", "wallets-safety", "market-fundamentals", "reading-charts", "risk-strategy", "solana-onchain"] }
```

To rename a world slot, rename its folder, its `id` in `world.json` and its entry here.

## world.json

```json
{
  "id": "market-fundamentals",
  "status": "live",
  "title": "Market Fundamentals",
  "blurb": "Why prices move, how to read a candle, and how to spot a trend.",
  "art": { "diorama": "mf.diorama", "fragment": "atlas.fragment" },
  "missions": ["mf-01-supply-demand", "mf-02-candlesticks", "mf-03-trends"],
  "mastery": "mf-mastery"
}
```

- `status`: `"live"` (playable) or `"planned"` (shown as "Coming soon").
- `missions`: story missions **in play order**. Add new ones at the end so players keep their progress.
- `mastery`: the world's final challenge, or `null`.
- `art` (optional): art slot ids. Until art is approved the app shows a labelled placeholder.

## Unlock rules (automatic)

1. World 1 is open. Each next world opens when the previous world's mastery challenge is cleared.
2. Story missions open one at a time, in the order listed.
3. The mastery challenge opens when every story mission in its world is cleared.

## Mission file

The file name must be `<id>.json`. Ids use lowercase letters, digits and dashes, and must be unique across the whole campaign.

```json
{
  "id": "mf-02-candlesticks",
  "kind": "story",
  "title": "Understanding candlesticks",
  "goal": "Read open, high, low and close from one candle.",
  "steps": [ ...steps, played top to bottom... ]
}
```

`kind` is `"story"` or `"mastery"`. Every mission follows **Learn → Practise → Conquer**: each step has a `phase` of `"learn"`, `"practise"` or `"conquer"`. Step ids must be unique inside the mission.

### Step: card (teaching)

```json
{ "kind": "card", "id": "m2-c1", "phase": "learn",
  "title": "One candle, one time period",
  "body": "A candle sums up every trade in one time slot…",
  "art": "mf.m2.card1",
  "demo": { "illustration": true, "labels": true, "candles": [[100, 112, 95, 108]] } }
```

- `why` (optional): one "Why it matters" sentence, shown on its own highlighted line under the body. Lesson cards should have one.
- `say` (optional): the mentor's speech bubble on this card (only shown on a mission's first card). Without it, the world mentor's default lesson line from `src/content/mentors.ts` shows.
- `ask` (optional): a "what do you already know?" check with no wrong answer: `{ "prompt": "…", "options": [{ "label": "…", "reply": "…", "skipTest": true? }] }`, 2 to 4 options. The mentor answers the pick with `reply`; `skipTest: true` also offers the world's skip test. Not scored. Used on the meeting card of each world's first mission.
- `tv` (optional): a real historical image (photo, NFT, document) shown on a retro TV with scan lines: `{ "src": "/history/<name>.jpg", "alt": "…", "credit": "…", "sourceUrl": "https://…", "caption": "…"? }`. Files live in `public/history/`; use only public-domain or free-licence images (e.g. Wikimedia Commons) and credit them as the licence asks. Until the file exists the TV shows "NO SIGNAL".
- **Text style:** in `body`, `why` and `ask`, write **bold** with `**word**` for the main words; lines starting `- ` are bullets (`- Term: rest` bolds the term).
- `art` (optional): an art slot id for the illustration.
- Line breaks (`\n`) in `body` are kept, so a recap can list one point per line.

**Lesson cards (owner, 2026-12-11):** as many learn cards as the mission needs, each short: 20–45 words (hard max 50), one idea, the 1–3 main words in **bold**, bullets for lists, and a `why` line of 15 words or fewer. Split a long card in two rather than make it bulky (owner, 2026-12-11: "don't make bulky explanations").

**Mission layout (owner, 2026-12-11):** learn in blocks of 2–3 cards (never more than 3 in a row; the meet card counts as one), each followed by 1–2 quick questions (ids `k1`…) on only those cards. After the last block: the `recap` card (phase `practise`), then a mixed review of 4–6 questions over the whole mission, then the `live` step if there is one. `tests/missionLayout.test.ts` enforces this for story missions; mastery challenges are exempt.

**Story (owner, 2026-12-11):** the player is the learner ("you"). Sollie, the dodo everyone on the island knows teaches crypto, guides you to each mentor in turn; he jokes and nudges but is never the confused one. Each world's first mission opens with a `"id": "meet"` card (art `<prefix>.meet`): Sollie introduces you, the mentor reacts in character (some happy, some annoyed), and an `ask` level check ("what do you already know?") whose "Quite a lot" option offers the skip test. Later missions open by linking back ("Yesterday you…"). Use the real term and explain it. A card that teaches a term is titled plainly with it, e.g. "What is decentralisation?", "What is market cap?"; other cards get direct titles ("How to work out …", "Example: …"). No numbers in mission titles (the UI numbers missions 1.1, 1.2…). Every question, live ones included, must be answerable from cards placed before it in this or an earlier mission. Each story mission ends its practice with one scenario question (apply the idea to a situation) and a card with `"id": "recap"` titled "Recap: what you now know", 3 lines, placed just before the live step.

**Glossary check:** `content/campaign/glossary.json` lists key terms with the mission that teaches them (`term`, `aliases`, `taughtIn`, optional `live` challenge ids). `npm test` (tests/glossary.test.ts) fails if a term is asked before its teaching card, in an earlier mission, or by an earlier live step that needs it. When you teach a new key term, add it.
- `demo` (optional): a small drawn chart instead of art. `labels: true` labels Open/High/Low/Close on a single candle.

### Step: choice (multiple choice)

```json
{ "kind": "choice", "id": "m2-q1", "phase": "practise",
  "prompt": "A candle opens at 50 and closes at 46. What is it?",
  "choices": [ { "id": "bullish", "label": "Bullish" }, { "id": "bearish", "label": "Bearish" } ],
  "answer": "bearish",
  "explain": "It closed below where it opened, so it's bearish." }
```

- 2 to 5 choices. `answer` is a choice `id`.
- `explain` is shown after every answer, right or wrong.
- Optional `"chart": { "illustration": true, "candles": [...], "highlight": 2 }` shows a chart above the question. `highlight` rings one candle (0 is the leftmost).

### Step: chart-pick (tap a candle)

```json
{ "kind": "chart-pick", "id": "m2-q3", "phase": "practise",
  "prompt": "Practice chart (an illustration). Tap the bullish candle.",
  "chart": { "illustration": true, "candles": [[105,106,99,100],[100,101,95,96],[96,104,95,103],[103,104,97,98]] },
  "answer": 2,
  "explain": "The third candle opened at 96 and closed at 103…" }
```

`answer` is the candle index, where 0 is the leftmost candle.

### Step: live (real market challenge)

```json
{ "kind": "live", "id": "m2-live", "phase": "conquer", "challenge": "candle-reader",
  "title": "Candle Reader", "intro": "Real 30-minute Solana candles from CoinGecko." }
```

The server replaces this step with questions built from **real CoinGecko data**. Answers are computed from that data, and a question is skipped when the data gives no clear answer. Available challenges:

| challenge | Data | Questions |
|---|---|---|
| `market-pulse` | 24h price change and volume, SOL/BTC/ETH | direction, biggest move, most traded |
| `candle-reader` | last 12 real 30-minute SOL candles | bullish/bearish, widest range, majority |
| `trend-spotter` | ~29 daily candles (built from real 4-hour data), name hidden | up/down/sideways by the stated rule, end vs start |
| `coin-ranking` | price and market cap of BTC, ETH, SOL, USDC, USDT | value of 0.01 BTC, biggest market cap, a $1 coin vs a pricier one |
| `supply-check` | circulating and max supply | share of the 21M Bitcoin already out, which coin has a cap, market cap = price × supply |
| `stablecoin-peg` | USDC/USDT price and 24h change | is USDC within a cent of $1, which coin is the stablecoin, which moved less |
| `range-finder` | last 14 complete daily candles of SOL | highest high (resistance), lowest low (support), is the last close near the top or bottom |
| `moving-average` | 7-day average of daily closes | is price above or below it, is the average rising or falling |
| `volatility-check` | 14 days of daily ranges for SOL, BTC, ETH | which swings most (only with a clear gap), typical daily swing, widest day |
| `global-market` | CoinGecko `/global` | Bitcoin dominance over or under half, total market cap, whole market up or down in 24h |
| `percent-change` | 7 daily closes | 7-day change bucket, hypothetical "$100 became" maths (not advice) |

New challenge types need engineering (ask Claude); once built, any mission can use them by id.

### Candles

Authored candles are `[open, high, low, close]`. High must be ≥ open and close; low must be ≤ open and close.

## Hard rules (the check enforces them)

- **Authored charts are illustrations.** Every authored `chart` and `demo` must say `"illustration": true`, and the app labels them "Illustration". Only `live` steps show real market data. Never write real-looking prices and present them as real.
- No `data` field in authored content. The server sets it on live questions only.
- No trading advice and no price predictions in any text, Sollie lines included.

## Check your files

```bash
npm run content:check
```

It lists every problem with its file and step. Fix the problems and run it again until it passes. The app refuses to build with invalid content.

## Art slots

Ids like `mf.m2.card1`, `market-fundamentals.node.3` and `market-fundamentals.mastery.node` are art slots. Known slots are listed in `src/content/assets.ts`. Unknown ids still show a labelled placeholder, so content never waits for art.

## Tap exercises: match, order, fill

Besides `choice` and `chart-pick`, a mission step can be one of these. Each needs `id`, `phase`, `prompt` (keep it short) and `explain`.

```json
{ "kind": "match", "id": "q1", "phase": "practise", "prompt": "Match each wallet to its network.", "explain": "…",
  "pairs": [{ "left": "Phantom", "right": "Solana" }, { "left": "MetaMask", "right": "EVM" }] }

{ "kind": "order", "id": "q2", "phase": "practise", "prompt": "Put the steps in order.", "explain": "…",
  "items": ["First step", "Second step", "Third step"], "ends": ["First", "Last"] }

{ "kind": "fill", "id": "q3", "phase": "practise", "prompt": "Fill the gaps.", "explain": "…",
  "text": "A green candle closed ___ its open.", "options": ["above", "below"], "answer": ["above"] }
```

- `match`: 2 to 5 pairs, every right-hand item different. The right column is shuffled on screen.
- `order`: 3 to 6 items, written in the right order. They are shuffled on screen. `ends` is optional.
- `fill`: 1 to 3 blanks written `___`, 2 to 8 `options`, `answer` lists one option per blank.

Live challenges also produce `bar-pick` (tap the right bar of a real bar chart) and charts drawn from real data (bars, a price line, a donut). Those are built from CoinGecko data only; they can't be authored.
