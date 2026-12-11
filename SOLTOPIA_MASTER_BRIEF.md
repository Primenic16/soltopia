# Soltopia: master brief

**Status:** approved direction, effective 2026-12-09. This is the single source of truth for what Soltopia is.
**Replaces:** the original brief, now archived at [docs/legacy/SOLTOPIA_BRIEF_FOR_CHATGPT_v1.md](docs/legacy/SOLTOPIA_BRIEF_FOR_CHATGPT_v1.md) (Mauritius-shaped island, five lands with teachers, leagues and gifts). Where anything in the repo disagrees with this brief, this brief wins.

Paste this whole file into ChatGPT when briefing it.

---

## 1. Team and decisions

| Who | Role |
|---|---|
| The project owner | Final decision-maker. Approves art, content and direction. |
| ChatGPT | Creative direction, artwork, UI design, curriculum, educational content, questions, feedback, Sollie dialogue. |
| Claude | Lead software engineer: engine, data, APIs, progression, integration. |

Claude does not redesign Sollie, generate final artwork or write the final curriculum. ChatGPT does not change engineering rules (data, keys, wallet).

## 2. What Soltopia is

A **progression-based trading education adventure game** for young adults. It is inspired by Nintendo game interfaces, Duolingo and CodyCross, with its own identity.

- Next.js responsive web app (phone and desktop).
- An **original fictional tropical island** with subtle futuristic elements. (Not Mauritius-shaped; that was the old direction.)
- **Premium illustrated 2.5D artwork.**
- Brand colours: **Solana purple and mint**.
- **Tropical daylight** for adventure environments (missions, dioramas).
- **UI colours (project owner decision, 2026-12-09):** pale mint and light backgrounds across the app, **purple buttons** and calls to action, dark ink text. Mint is kept for "correct" feedback. This replaces the earlier "mysterious twilight for menus and competitive modes"; twilight can return as an illustration mood in art, not as the UI background.
- **Nintendo-inspired game menu** with a **Duolingo-inspired tactile UI**: chunky pressable buttons, instant feedback.

## 3. Sollie

- **The Sollie design must be preserved.** No redesign. **Official character master (locked 2026-12-09): `art/sollie_official.png`** (cartoon sticker style with bold black outlines, waving; replaced the 3D clay version, now `art/archive/sollie_official_clay_v1.png`). It is an artistic benchmark for the whole cast. The app still shows the earlier flat sticker art (`art/sollie_main.webp`, in-app `public/art/sollie.webp` and the six reactions in `public/art/reactions/sollie_*.webp`) until matching official reactions exist.
- Personality: **mischievous, sarcastic and entertaining**.
- **Adjustable roasting intensity**, chosen at onboarding and changeable later. The engine has three levels: Gentle, Cheeky and Savage.
- Roasts tease the answer. They never target the player's money, looks or intelligence, and they never give trading advice.
- **Personal Sollie companion profile**: the player's relationship with Sollie (name, goal, level, roast setting, progress).

## 3b. Arnold the Gekko (locked 2026-12-09)

- **Official character master: `art/arnold_official.webp`.** Green gecko, purple vest, white shirt, cargo shorts, sandals, holding a chart tablet. Second artistic benchmark (2 of 9 characters locked).
- Role: market data specialist in Soltopia's fictional world. He appears when real market data is retrieved from the CoinGecko API and helps players read charts and market moves.
- Personality: friendly, knowledgeable, analytical; the counterbalance to Sollie's roasting.
- **Pending: CoinGecko's permission for the mascot link.** Until it is granted, don't present Arnold as CoinGecko's own mascot in the app, and keep the "Data powered by CoinGecko" attribution separate from him.

## 3c. Ellie, Mentor 01: Market Fundamentals (locked 2026-12-09)

- **Official character master: `art/ellie_official.webp`.** Tropical floral jumpsuit, red sash, woven handbag, gold accessories, no hat. Black line art and bold cel shading, consistent with Sollie and Arnold.
- Profession: **artist entrepreneur** (changed from boutique owner by the owner, 2026-12-09). Personality: charismatic, ambitious, stylish, business-savvy.
- Teaches: supply and demand, buying and selling, pricing, profit margins and market trends (the Market Fundamentals world).
- Character production: 3 of 9 approved (Sollie, Arnold, Ellie).

## 3d. Bernie the lifeguard, Mentor 02: Wallets and Safety (2026-12-09)

- **Character master: `art/bernie_official.webp`.** A sea turtle lifeguard: red lifeguard shorts with white stripe, whistle on a black cord, red rescue buoy with rope, red wristband, belt pouch. Black line art and bold cel shading, consistent with Sollie, Arnold and Ellie.
- Role (confirmed by the project owner, 2026-12-09): mentor for World 2, Wallets and Safety: wallets, keys, seed phrases, scams and rug pulls. A lifeguard keeps you safe in the water; Bernie keeps your wallet safe.
- Character production: 4 of 9 (Sollie, Arnold, Ellie, Bernie).

## 3e. Kim the architect, Mentor 04: Reading Charts (2026-12-09)

- **Character master: `art/kim_official.png`.** Architect: black hair in a high bun with gold hair sticks, sunglasses on her head and a yellow hibiscus; gold earrings; cream shirt with sleeves rolled, yellow utility vest, compass pendant; red patterned sash; olive cargo trousers rolled at the ankle, brown boots; tool pouch with pens and a tape measure; blueprint rolls under one arm, a set square in the other hand; black watch. Same line art and cel shading as the cast.
- Role (confirmed by the project owner, 2026-12-09): mentor for World 4, Reading Charts. A chart is a blueprint of what buyers and sellers already did.
- Character production: 5 of 9 (Sollie, Arnold, Ellie, Bernie, Kim).

## 3f. Paul the chess master, Mentor 05: Risk and Strategy (locked 2026-12-09)

- **Character master: `art/paul_official.webp`.** Silver hair, white beard and moustache, golden spectacles on a chain; cream linen suit with sleeves pushed up, navy floral waistcoat with a gold watch chain, white open-collar shirt, burgundy patterned scarf with fringes, gold knight pin on the lapel; brown belt, gold wristwatch, brown loafers. Signature accessory: a black chess knight.
- Personality: wise, sophisticated, patient and strategically minded.
- Role (locked by the project owner, 2026-12-09): mentor for World 5, Risk and Strategy.
- Character production: 6 of 9 (Sollie, Arnold, Ellie, Bernie, Kim, Paul).

## 3g. All-animal cast (2026-12-09)

- The project owner moved the whole cast to animals, every character drawn at about the same size.
- **Ellie** is now a deer (master `art/source/ellie_deer_master.webp`). Her old human art is archived in `public/art/archive/v2/`.
- **Kim** is now a red panda architect (master `art/source/kim_redpanda_master.webp`): purple goggles, pencil behind the ear, gold earring, purple bandana, cream shirt, tan utility vest, olive cargo trousers, brown boots, tool pouch with ruler and set square, blueprint roll and a blueprint tablet. Human Kim is archived.
- **Paul** is now an owl chess master (master `art/source/paul_owl_master.webp`): straw hat with a chequered band and red hibiscus, round gold glasses, red neckerchief, chequered vest with gold trim and a gold knight pin, cream shirt, tan rolled-up shorts, brown sandals. Human Paul is archived. The cast is now all animals.
- **Flint** is a grey tabby cat, World 6 mentor, Solana and On-chain (2026-12-09): purple sunglasses on his head, headphones round his neck, black and purple hoodie jacket with neon cyan trim, white tee, dark cargo shorts, smartwatch, purple and cyan sneakers, glowing chart tablet. Lines are placeholders. Art file still to be added.
- **Bernie V2** (style benchmark): master `art/source/bernie_v2_master.webp`, now in the app. V1 is archived in `public/art/archive/v2/`.

## 3h. Ali the otter, Market Fundamentals mentor (official master locked 2026-12-09)

- **Official character master: `art/source/ali_otter_master.webp`.** Straw hat, red hibiscus, floral bandana, olive fishing vest, blue shorts and woven basket. Art style follows the Sollie, Arnold and Bernie V2 benchmark.
- Profession: fisherman. Chapter 3: Market Fundamentals. **This replaces Ellie as that world's mentor (section 3c).** Ellie moved to World 1, Crypto Basics (project owner, 2026-12-09); her lines there are placeholders too.
- Ali's app lines are placeholders until ChatGPT writes his voice.

## 3j. Flat 2D cast, the in-game look (owner, 2026-12-10)

- The owner moved the whole cast to **simple flat 2D vector, no outlines**, to match the Minimal UI and the flat props: "keep flat bernie for the game. lock in new characters folder", then "make everyone 2d like this".
- **Flat Bernie is LOCKED** and is the reference for proportions, size, level of simplification and style for everyone. All nine flat characters live in `art/characters_2d/` (transparent PNGs, raw images in `raw/`, `lineup.jpg`, README with each fix).
- The comic sheets below (3i) stay the **identity reference**: every outfit and accessory detail comes from them. The flat versions are what the game shows.
- Still to do: flat mood faces (hello, think, cheer, wrong, proud) and face icons; until then `/play` mood art is the comic style.

## 3k. In-game look, LOCKED (owner, 2026-12-11: "i like this, lock it")

- The Minimal UI with the flat 2D cast (3j) on top of the logo-wave page background: the logo's layered purple, sky and mint waves (ChatGPT art, `art/source/bg/waves_bg_v1.png`) as a top, middle and bottom band behind every pale screen, at **23% opacity**. Cards stay solid white on top.
- Screens as approved: Home (continue card with the mentor, stat tiles, island progress), the world road (wide S-bends, hexagon badges, mentor and painted props beside it), lessons (card art, mentor bubble, "Got it" bar).
- Details and file names: `docs/ui/STYLE_SYSTEM.md`. Card-art style (code or Fluent 3D) is still open.

## 3i. Art direction: human cast in Nathalie's style (locked by the project owner, 2026-12-09)

- **Style benchmark: Nathalie** (`art/source/nathalie_sheet_master.webp`). Bold cartoon with attitude: thick clean outlines, flat bright colours, light cel shading, big expressive faces, young-adult proportions. First briefed as "anime"; the owner then chose to match Nathalie exactly. Every human character follows her style.
- **The whole cast is human.** All the animal mentors are removed. The owner found the animal cast looked like a kids' story; Soltopia is for young adults.
- The six mentors keep their names, worlds and professions (3h above and the table in section 4), and are redesigned as human characters in Nathalie's style.
- The animal art is archived, not deleted: in-app files in `public/art/archive/v2/animal_cast_2026-12-09/`, masters in `art/source/`. The app shows placeholders until the new art is approved.
- Superseded: "3g. All-animal cast", the animal looks in 3h, and the reaction brief `docs/CHATGPT_REACTIONS_BRIEF.md`.
- **Nathalie is LOCKED** (project owner, 2026-12-09): master sheet `art/source/nathalie_sheet_master.webp`. Long wavy blonde hair with a red hibiscus, green eyes, tanned skin, gold hoops and bangles, red bead bracelet, shell necklace and anklet, white ribbed crop top, red floral open shirt worn off the shoulders, white shorts with a brown belt and a thigh pouch, red platform sandals. Five expressions: laughing, sulking, mocking, puzzled, smug. Her style sets the bar for the cast. HD 4x versions (full body 2328×6128) are in `art/source/nathalie_hd/`, for promo and video use. Final lock confirmed by the owner after the upscale (2026-12-09).
- **Ellie is LOCKED** (owner, 2026-12-09). World 1 mentor, now an **artist entrepreneur**, in Nathalie's style: master sheet `art/source/ellie_sheet_master.webp`, HD in `art/source/ellie_hd/`. Long curly brown hair in a high ponytail, mint and purple bandana, yellow sunglasses on her head, triangle earrings, purple watch, white off-shoulder top, purple apron dungarees with a mint sash and a tablet pocket, cream cargo trousers, purple sneakers.
- **Ali is LOCKED** (owner, 2026-12-09; the fixed sheet with clear fish and the bracelet in every pose). World 3 mentor, fisherman, in Nathalie's style: master sheet `art/source/ali_sheet_master.webp` (first version kept as `ali_sheet_master_v1.webp`), HD in `art/source/ali_hd/`. Older (grey streak and grey beard), long black wavy hair, frayed straw hat with a blue band, blue hibiscus shirt open over a white tee, shell pendant, bead bracelet on his right wrist, watch on his left, tan cargo shorts, net bag of fish and a leather pouch at his hip, a striped towel, navy sandals.
- **Bernie is LOCKED** (owner, 2026-12-09, comic-style redraw `Soltopia_Bernie_Locked_4K`). World 2 mentor, lifeguard: master `art/source/bernie_sheet_master.webp` (4K), cuts in `art/source/bernie_hd/`. Young and muscular, long dreadlocks with red and yellow beads, red sunglasses on his head, gold hoop earring, full beard, swirl tattoo on his right shoulder, red whistle cord with a yellow whistle, black sports watch, red board shorts with white crosses, red rescue can with a yellow rope and a first-aid pouch, red slides. The earlier, more realistic sheet is archived as `bernie_sheet_master_drift.webp`.
- **Paul is LOCKED** (owner, 2026-12-09, comic redraw `Paul_4K`). World 5 mentor, chess master: master `art/source/paul_sheet_master_locked_4k.png`, upscaled 8K master `paul_sheet_master_locked_8k.png`, cuts in `art/source/paul_hd/`. Older, wavy silver hair, grey beard, white shirt with rolled sleeves, black waistcoat with a gold chess-knight pin, purple tie, gold watch chain, square gold watch, purple jacket over one shoulder, dark trousers, black shoes. Expressions: laughing, proud (hand on heart), thinking, worried, welcoming. The black-line and first 4K versions are archived.
- **Kim is LOCKED** (owner, 2026-12-09, v2 sheet). World 4 mentor, architect, in Nathalie's style, v2 installed 2026-12-09 (fixed pens, jeans, belt, tape measure, hands, laces): master `art/source/kim_sheet_master_v2.png`, upscaled `kim_sheet_master_v2_4x.png` (6144×4096), cuts in `art/source/kim_hd/`. Dark purple-black hair in a messy bun with a yellow pencil through it and a purple band, thin wire glasses, **pearl drop earrings** (v2 look, locked by the owner), cream blazer with a purple collar and rolled sleeves, black top, gold pendant, gold bangles, brown belt, tool pouch with a purple marker, a white marker and a yellow pencil, a clipped tape measure, ripped blue jeans rolled at the ankle, brown lace-up boots with yellow laces, blueprint rolls. Expressions: laughing, proud (arms crossed), thinking, worried, winking. v1 is archived.
- **Ravi** (World 6 mentor, on-chain explorer; **replaces Flint**, owner 2026-12-09) in Nathalie's style: master `art/source/ravi_sheet_master.webp`, HD in `art/source/ravi_hd/`. Spiky black hair with shaved side lines, mint headband with dark sunglasses on top, short beard, gold hoop earring, black and purple zip hoodie with mint trim and two white sleeve stripes, purple and mint headphones round his neck, white tee, square pendant, bead bracelets on his right wrist, watch on his left, black track pants with two white stripes (keep two, never three), white sneakers. Expressions: cheering, thinking, idea (light bulb), focused on a laptop, shocked.
- **Fonts LOCKED** (owner, 2026-12-09, concept board option Q): **Luckiest Guy** for the logo, titles, buttons and short punchy labels; **Nunito Sans** for questions, lessons and all reading text. Both free on Google Fonts. Concept board: `~/Downloads/soltopia_ui_brief/font_concept_OPQR.png`.
- **Next (owner, 2026-12-10):** a special background for each character, and the visuals and backgrounds for the vertical mission path. Brief for ChatGPT: `docs/CHATGPT_WORLDS_BRIEF.md` (per world: a 3:2 scene and a 2:3 repeating path background; Ali first).
- **Style references for every new sheet: Nathalie, Ellie and Ali** (the three locked sheets). Give ChatGPT `nathalie_sheet.png` and `ali_sheet.png` with every character request.
- **Sollie (dodo) and Arnold (gecko) stay as animal mascots** (project owner, 2026-12-09). They are the only animals: companion mascots next to the human cast. Their art is unchanged.

## 4. Story (project owner, 2026-12-09)

**You suck at crypto.** Then you meet **Sollie the dodo**, who roasts you and tells you to travel to **Soltopia**: an island where everything is bought and sold with crypto, everyone is crypto native, and it's a huge crypto hub.

**Sollie is a super roaster (owner, 2026-12-09).** The game opens with Sollie asking you an impossible crypto question. Every answer is wrong. He roasts you for it, says "you suck at crypto", and flies you to Soltopia, a crypto-native island where everyday people each teach you one concept.

- **Roast meter at the start.** Sollie asks your age (18 or older, or under 18) and your roast tolerance on a meter bar: Gentle, Cheeky, Savage. **Savage is 18+ only.** Under-18 players top out at Cheeky, and old saves with no age also get Cheeky until the player ticks "I'm 18 or older" in My Sollie.
- **Hundreds of roast lines** in `src/content/roasts.ts` (2026-12-10: Savage rewritten to be super rude to the player, about 180 lines; the old savage lines moved to Cheeky): right and wrong lines for each level. Gentle and Cheeky roast the answer. Savage is super rude to the player (skills, focus, choices, brain cells) but never disrespectful: never looks, body, identity, family, money situation; no slurs or sexual jokes; mild swearing (damn, hell, crap, bloody) in Savage only, no strong swear words; never a trade call or price prediction. A test checks the count, duplicates and trade-call words. ChatGPT may polish the voice; keep the rules.

On the island, **Sollie guides you through 6 mentors**, one per world, to make you crypto native:

| World | Mentor |
|---|---|
| 1 Crypto Basics | Ellie, artist entrepreneur |
| 2 Wallets and Safety | Bernie, lifeguard |
| 3 Market Fundamentals | Ali, fisherman |
| 4 Reading Charts | Kim, architect |
| 5 Risk and Strategy | Paul, chess master |
| 6 Solana and On-chain | Ravi, on-chain explorer (replaced Flint, 2026-12-09) |

**Nathalie, your long-term rival, is on the island too.** She wants to be crypto fluent as much as you do, but she's arrogant, cocky and mocks you all the time. **You have to surpass her.**

- Nathalie is the face of the **Daily Rival Challenge**. She's a fictional character, never presented as a real online player.
- She can also turn up in the story: on the world screens, after a mastery challenge, or when you pass her.
- Navigation stays menus, the map and dioramas. **No character movement engine.**

**$TOPIA, the island's money (project owner, 2026-12-11).** Players earn **$TOPIA**, Soltopia's own Solana token, by playing. On the island everyone pays in $TOPIA: players spend it to buy things in the shops and stalls of the worlds. The gold coins in the official logo (logo 67) are $TOPIA coins.
- What it buys, the earn rates and the shop screens are still to design.
- Whether $TOPIA is only an in-game currency or a real token on Solana is an open question for the owner (see below). Until then it is in-game only, so the hard rules hold: no real money, the app never moves funds, and no text says $TOPIA is worth money or will go up.

**Open questions (project owner decides):**
- **Atlas fragments.** The earlier story (Sollie lost "The Lost Atlas"; missions earn fragments) is still in the app as the fragment counter and reward. Keep it as a collectible, or replace it with something that fits the new story?
- **$TOPIA on-chain or in-game?** A real Solana token needs a mint, wallet claims and a legal check, and clashes with "no real money" in the hard rules. An in-game balance works now with no wallet.

## 5. Campaign: 6 worlds, 60 story missions

The three Market Fundamentals missions are the **first implementation milestone, not the whole game**. The target is a substantial campaign that takes players **several weeks** to complete.

| | Count |
|---|---|
| Worlds | 6 |
| Story missions per world | 10 |
| Story missions in total | 60 |
| Territory mastery challenges | 6 (one per world) |
| Daily Rival Challenges | Repeatable, every day |

- **Progressive difficulty** from complete beginner to advanced market knowledge.
- **Curriculum v2 (project owner decision, 2026-12-09): start from zero.** The world order, titles and every mission's learning goal are in [docs/CURRICULUM_V2.md](docs/CURRICULUM_V2.md), modelled on Binance Academy, Coinbase Learn and Coin Bureau: concepts → safety → markets → charts → risk → ecosystem.
  1. Crypto Basics (what money, crypto and a blockchain are)
  2. Wallets and Safety
  3. Market Fundamentals (missions 1–3 and the mastery are built)
  4. Reading Charts
  5. Risk and Strategy
  6. Solana and On-chain
- ChatGPT writes each mission's cards, questions and lines from that plan; the project owner approves.
- **Skip tests:** every world's mastery challenge can be taken early as a skip test (no retries, 80% first-try plus the real-data step). A pass completes the world; a fail can be retaken the next day. Players who say at onboarding that they're not brand new are offered it on the map.
- Unlocks: missions open one at a time; the mastery challenge opens when all 10 story missions in its world are cleared; clearing the mastery (or passing the skip test) opens the next world. Worlds with no content yet show as coming soon and don't block the worlds after them.

### Every mission: Learn → Practise → Conquer

1. **Learn**: short teaching cards.
2. **Practise**: interactive questions (multiple choice, tap-the-candle) with immediate feedback and an explanation every time.
3. **Conquer**: a challenge using **real CoinGecko market data**.

Content is data, not code: every mission is a JSON file. ChatGPT writes missions in the format in [docs/CONTENT_FORMAT.md](docs/CONTENT_FORMAT.md), and `npm run content:check` validates them.

## 6. Rewards and modes

- **XP, streaks, Atlas fragments**, **Solana achievements** and **$TOPIA** (earned by playing, spent in island shops; see section 4).
- First-clear rewards are paid **once**. Replays pay practice XP only.
- **Daily Rival Challenge**: real CoinGecko data, against a **fictional rival character**. It is not simulated real online players and has no multiplayer.
- **Personalised onboarding**: name, goal, experience level, roast intensity.

### Planned features (project owner, 2026-12-09)

Not built yet. Every screen must leave room for them, on phone and desktop.

- **Leaderboards**: real players ranked by XP and Daily Rival scores (weekly and all-time). Needs player accounts and a server-side store; scores are checked on the server, never trusted from the browser. The fictional Rival stays separate and is never shown as a real player.
- **Solana wallet connection**: connect Phantom, Solflare, Backpack and other Solana wallets with the standard Solana wallet adapter, for sign-in and achievements. Read-only by default: the app asks only for the public address and never for a seed phrase or private key, and it never moves funds.
- **Wallet lessons with real wallets**: lessons name real wallets (Solana, EVM and hardware) with links to their official sites, checked by hand. No paid placements; "not advice, pick what suits you". First one shipped: World 2, "Real wallets: Solana and EVM".

## 7. Hard rules

- **Never invent market data or present synthetic data as real.** Hand-made example charts are always labelled "Illustration". Real charts come only from CoinGecko and show their source and fetch time. If live data fails, the app says so and never fills in fake numbers.
- **Never expose API keys or wallet secrets.** Keys live only in `.env.local` or the host's environment settings, never in chat, code or commits.
- **No trading advice and no price predictions.** Practice only; no real money.
- **Official links only.** Any wallet, exchange or project link in a lesson points to its official site, checked by hand before it ships. If a site can't be checked, it's left out.
- **Out of scope for the sprint:** real-money trading, token economies, multiplayer infrastructure, movement engines, complex inventory systems.
- **Preserve all existing artwork and code.** Nothing is deleted; superseded material is archived.

## 8. Hackathon milestone vs full game

- **Hackathon milestone:** World 1 (Market Fundamentals) fully playable end to end, with real data, rewards and a mastery challenge. One complete experience beats many unfinished features.
- **Then:** scale content across Worlds 2–6 with the same engine and no new UI components per mission.
- The hackathon demo must not limit the campaign design. Build for the full 6-world game.

## 9. Existing material

- **Kept:** Sollie (approved, unchanged). Original artwork of the other characters and lands stays in `art/` and `public/art/`.
- **Undecided:** whether the earlier supporting cast (Pennie, Shelly, Professor Mochi, Zuzu, Pip, Bandit, Ravi, Teo, Bruno) has a role in the new direction. The project owner decides.
- **Superseded docs** (old direction, reference only): `docs/legacy/SOLTOPIA_BRIEF_FOR_CHATGPT_v1.md`. Also from the old direction: `CURRICULUM.md`, `STRUCTURE.md`, `GAME_ASSETS.md`, `CHARACTERS_CHATGPT.md`, `PROPS_CHATGPT.md`.

## 10. Where things are (engineering)

| What | Where |
|---|---|
| Redesign code | branch `redesign` |
| Playable game | `/play` → world → mission |
| Campaign content | `content/campaign/` |
| Content format for ChatGPT | `docs/CONTENT_FORMAT.md` |
| Art slots (placeholders until art is approved) | `src/content/assets.ts` |
| Real-data challenges | `/api/challenge`, `src/lib/market/challenges.ts` |
| Old island app (kept, old cast) | `/old` (`/` now opens `/play`, 2026-12-11) |
