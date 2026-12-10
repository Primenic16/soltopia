# Soltopia UI style system

**Status:** draft for the owner's review, 2026-12-10. Branch `ui-style-system`.
**Code:** tokens and components in [`src/app/play/kit.css`](../../src/app/play/kit.css), React components in [`src/components/ui/kit.tsx`](../../src/components/ui/kit.tsx). First screen built with it: Home ([`src/components/play/HomeScreen.tsx`](../../src/components/play/HomeScreen.tsx)).

## The idea in one line

The **layout, spacing, hierarchy and calm** of the owner's learning-dashboard reference ([`reference_learning_dashboard.webp`](reference_learning_dashboard.webp)), drawn in **our comic sticker style**: thick ink outlines, solid offset shadows, flat bright colours, Luckiest Guy for headings and big numbers.

What we take from the reference: a greeting header, one hero card with art breaking out of it, big-number stat tiles with a coloured corner, a weekly bar chart, cards with chips and face stacks, a floating dark pill nav, lots of air.
What we don't take: soft shadows, no outlines, pastel blur, gradients.

## Two themes: Minimal and Comic (a player setting)

The owner kept **both looks as a player setting** (2026-12-10). It's **one component set with two themes**, switched by `data-theme` on `.play`. There are no copies of any screen.

- **Saved in the player's save:** `profile.theme: "minimal" | "comic"` (`src/lib/progression.ts`). Old saves and unknown values migrate to the default; `tests/home.test.ts` covers it.
- **Default: Minimal.** This was the main session's recommendation; the owner hasn't overruled it. To flip it, change `DEFAULT_THEME` in `progression.ts`.
- **Switch in two places:** My Sollie → "Look" and the small switch at the top of Home. Both write the saved setting.
- **Every `/play` screen follows it:** PlayShell puts `data-theme` on `.play` for Home, map, world screens, missions, skip tests, rival, My Sollie and onboarding.
- Boards: `~/Downloads/soltopia_visual/58_*` to `63_*` (Home, a world screen and My Sollie, phone and desktop). Round 4 (Minimal folded with the owner's second reference `docs/ui/reference_purple_learning.webp`): `64_*` to `67_*`.

| | Comic (`data-theme="comic"`) | Minimal (`data-theme="minimal"`, default) |
|---|---|---|
| Outlines | 2–4px ink on everything | None (`--line*` = 0) |
| Shadows | Solid ink slab straight down | Soft, blurred, navy at low opacity |
| Headings, big numbers | Luckiest Guy | Nunito Sans 900, slightly tight |
| Ink / dark surfaces | `#1c1030` | Deep purple-navy `#1b1530` |
| Card face / page | Cream `#fffaf0` on pale mint | White on pale lilac `#f6f3fc` |
| Accents | Purple and mint | **Solana purple `#9945ff` and mint `#14f195` lead** (owner, 2026-12-10). Lilac `#d9c7ff` and butter `#fff0a6` are extra accents only |
| Chart | Mint bars, purple today | Hatched pale bars, purple pill for today (or the best day), dark tooltip |
| Active nav tab | Mint | Mint circle set apart from the dark pill by a ring |
| Stat tiles | Cream card, coloured corner | Solid colour blocks (mint, lilac, butter), white icon badge, ↗ |
| Character art | Ink outline where it breaks out | Soft drop shadow |

World colours, layout, spacing, data and characters are the same in both. Themes only swap **role tokens** (`--f-head`, `--fw-head`, `--ls-head`, `--progress`, `--chart-bar`, `--chart-today`, `--nav-active`, `--c-well`, the `--shadow-*`, `--go-shadow`, `--art-filter` and line tokens), plus a short list of overrides at the end of `kit.css`. When the owner picks one, the other can be removed in one place.

The rest of this document describes Comic, where the kit started. For Minimal, read the table above over it.

**Older screens in Minimal.** Map, world path, missions, rival and My Sollie aren't built from the kit yet. A block at the end of `kit.css` flattens them: no ink outlines, soft shadows, purple tactile buttons with their own darker edge, purple and mint path nodes, a flat page instead of the island backdrop (world screens keep their faint scene wash), and Nunito Sans for headings.

**Not themed yet (still comic in both looks):**
- The SOLTOPIA wordmark. It's the logo, so this is on purpose.
- Arnold's chart and data-table colours, and the candle-tap chart.
- The onboarding roast meter's gradient bar and the impossible-question roast bubble.
- The Daily Rival run screen internals beyond the shared cards, buttons and choices.
- HUD stat icons and achievement badges: they're still art placeholders.
- The world stage's cast shadow and cel shade (the mentor stays shaded to match the painted scene).

## Rules

1. **Screens compose the kit; they never restyle it.** A screen's CSS only places kit pieces (grid areas, gaps). If a screen needs a new look, it becomes a kit component or variant here first.
2. **Every visual value is a token.** No raw hex, px radius or shadow in screen CSS.
3. **Ink everywhere.** Every card, button, chip, tile, avatar and bar has an ink outline. Every raised thing casts a solid ink slab straight down. Never a blurred shadow.
4. **Flat colour.** One fill per surface. Texture only as flat comic marks (burst lines, stripes), never gradients for depth.
5. **Less imagery.** Characters appear in a few big moments (hero card, rival card, faces). Everything else is plain, readable cards.
6. **Honest data.** Numbers come from the save and the campaign. When data doesn't exist yet, show an empty state that says so. Never fake numbers, never market data in personal stats.

## Tokens

All tokens live on `.play` in `kit.css`. Older names (`--ink-line`, `--cream`, `--brand-purple`, `--brand-mint`) point at them, so earlier screens follow.

### Colour: brand

| Token | Value | Use |
|---|---|---|
| `--c-ink` | `#1c1030` | Every outline and shadow; dark surfaces (rival card, pill nav, go-button) |
| `--c-ink-soft` | `#5e4d78` | Secondary text, labels |
| `--c-cream` | `#fffaf0` | Card face |
| `--c-paper` | `#ffffff` | Inner wells: bar tracks, inputs |
| `--c-purple` / `-deep` / `-soft` | `#9945ff` / `#6b23c9` / `#efe3ff` | Primary action, XP, "today" |
| `--c-mint` / `-deep` / `-soft` | `#14f195` / `#0a9e61` / `#d2fbe6` | Correct, progress, active nav tab |
| `--c-sky` / `-soft` | `#4fb8ff` / `#dcf0ff` | Info, Sollie's avatar well |
| `--c-sun` / `-soft` | `#ffd23f` / `#fff4cc` | Streak, mastery, tape banners |
| `--c-coral` / `-soft` | `#ff6b8b` / `#ffe0e7` | Wrong, alerts, notification dot |
| `--c-locked` | `#d9d2e6` | Locked things |
| `--c-bg-app` | `#e6fbf1` | Calm screens (Home): flat pale mint |

### Colour: one set per world and mentor

Set by `data-world="<world-id>"` on any element (the `worldVars()` helper does it). Inside, use `--w-main`, `--w-deep`, `--w-soft` and `--w-on` (text colour on `--w-main`). A world with no entry falls back to purple, so new worlds need no code.

| World | Mentor | Idea | `--w-main` | `--w-deep` | `--w-soft` | `--w-on` |
|---|---|---|---|---|---|---|
| 1 Crypto Basics | Ellie, art loft | Orchid pink | `#ff7eb6` | `#c93d7f` | `#ffe3ef` | ink |
| 2 Wallets and Safety | Bernie, lifeguard | Rescue red-orange | `#ff6a3d` | `#c63d17` | `#ffe6dc` | white |
| 3 Market Fundamentals | Ali, harbour | Sea blue | `#4fb8ff` | `#1f78c8` | `#dcf0ff` | ink |
| 4 Reading Charts | Kim, architect | Pencil yellow | `#ffc93c` | `#b98500` | `#fff3cc` | ink |
| 5 Risk and Strategy | Paul, chess | Royal indigo | `#6f6cf2` | `#3f3cb8` | `#e6e5ff` | white |
| 6 Solana and On-chain | Ravi, on-chain | Neon mint | `#14f195` | `#0a9e61` | `#d2fbe6` | ink |

Six hues around the wheel, so no two worlds read alike. These are proposals from each mentor's outfit and world; the owner (and ChatGPT for art) can change any value in one line.

### Type

Luckiest Guy (`--f-display`) for headings, big numbers, buttons and short punchy labels. Nunito Sans (`--f-body`) for everything you read: questions, lessons, world names, sub-lines.

| Token | Size | Use |
|---|---|---|
| `--fs-xs` | 12 | Eyebrows (uppercase, 0.1em tracking, Nunito 900), chips |
| `--fs-sm` | 14 | Captions, labels |
| `--fs-md` | 16 | Body |
| `--fs-lg` | 18 | Card titles |
| `--fs-xl` | 22 | Section titles (display) |
| `--fs-2xl` | 28 | Hero title on phones, greeting |
| `--fs-3xl` | 36 | Page titles, hero title on desktop |
| `--fs-num` | 44 | Big numbers in stat tiles (display, tabular) |

### Space, radii, lines, shadow

- **Space (4-pt):** `--sp-1` 4 · `--sp-2` 8 · `--sp-3` 12 · `--sp-4` 16 · `--sp-5` 20 · `--sp-6` 24 · `--sp-8` 32 · `--sp-10` 40. Phone gutter 16; gap between Home blocks 20 (24 on desktop).
- **Radii:** `--r-sm` 10 · `--r-md` 16 · `--r-lg` 22 (cards, tiles) · `--r-xl` 28 (hero) · `--r-pill` 999.
- **Ink lines:** `--line-thin` 2px (chips, bars, small badges) · `--line` 3px (cards, buttons, tiles) · `--line-bold` 4px (hero card, go-button, big avatars).
- **Shadow recipe:** a solid ink slab straight down, never blurred, never sideways: `--shadow-sm` `0 3px 0 ink` · `--shadow` `0 5px 0 ink` · `--shadow-lg` `0 7px 0 ink`. On the dark rival card the slab is purple.
- **Press:** a pressable moves down `--press` (4px) and its shadow shrinks to 1px, so it feels pushed into the page.

## Components

| Component | Class / React | Recipe |
|---|---|---|
| **Card** | `.sx-card` / `<Card>` | Cream, 3px ink, `--r-lg`, `--shadow`, padding 16. Variants: `--tint` (world soft colour), `--dark` (ink face, cream text, purple slab). With `href` it's a pressable link. |
| **Hero card** | `.sx-hero` / `<HeroCard>` | World `--w-main` face, 4px ink, `--r-xl`, `--shadow-lg`. Flat burst lines and a soft sun in the corner. Eyebrow, display title (balanced), then a row with the go-button and a chip. The art stands on the card's floor and breaks out of its top edge by 56px, with an ink outline; the bottom is clipped by the card. Text keeps clear of the right 42%. |
| **Go-button** | `.sx-go` / `<GoButton>` | 64px ink circle, cream arrow, cream ring, ink slab under the ring. `--sm` 48px; `--mint` for dark cards. |
| **Stat tile** | `.sx-stat` / `<StatTile>` | Cream card, coloured corner (62px, top-left, rounded only on its inner corner) holding an ink-outlined icon; label (14, soft), big number (display 44), sub-line (12). Corner colour: purple default, `--sun`, `--mint`, `--sky`. |
| **Chip** | `.sx-chip` / `<Chip>` | Pill, 2px ink, 2px slab, Nunito 900 12px. Tones: cream default, `--dark`, `--world`, `--mint`, `--sun`. Optional icon. |
| **Face stack** | `.sx-faces` / `<FaceStack>` | 40px round faces (56px `--lg`), 3px ink, overlapping by 12px, world-soft well behind each; extra faces collapse into an ink `+N` disc. |
| **Bar (progress)** | `.sx-bar` / `<Bar>` | 14px track, white well, 2px ink; fill `--bar` (mint default, world colour in world cards) with an ink edge. |
| **Bar chart** | `.sx-chart` / `<BarChart>` | Columns with rounded tops, 2px ink, 3px slab. Mint bars; today purple; the value sits on top in an ink pill. Zero days are dashed outlines; future days fade. `compact` when every value is zero, paired with an empty-state note. **Only the player's own activity.** |
| **Buttons** | `.ui-btn` / `<TactileButton>` | Display font, 3px ink, 5px slab, `--r-md`. **Primary** = purple (`tone="primary"`), **secondary** = cream (`ui-btn--secondary`, same as `ghost`), **dark** = ink face with purple slab (`ui-btn--dark`). Mint and danger stay for feedback. |
| **World card** | `.sx-world` (a Card) | Top band in `--w-main` with a "World N" chip and the mentor's face; name (Nunito 900), count "3 / 10" (display number), world-coloured bar. Locked: grey band, grey face, ink lock badge, "Locked". Cleared: stripes on the band and a crown "Mastered". |
| **Rail** | `.sx-rail` | Sideways-scrolling row on phones (snap, no scrollbar), grid on desktop. |
| **Floating pill nav** | `.sx-nav` / `<PillNav>` | Ink pill floating 14px above the bottom, 7px padding, 56px round tabs. Active tab = mint disc with cream ring and ink icon; others are lilac line icons. Coral dot for something waiting. Desktop (≥900px): the same pill stands up on the left, labels shown. |
| **Section head** | `.sx-section__head` | Display title left, an accessory right (face stack, chip or `.sx-link`). |

### Round 4 pieces (from the purple learning reference)

Built for Minimal; Comic renders the same markup in its own style.

| Component | Class / React | Recipe |
|---|---|---|
| **Highlight** | `.sx-hl` / `<Highlight>` | One word on a butter marker band. Hero uses it on the last word of the mission title; Welcome on "Soltopia". |
| **CTA pill** | `.sx-cta` / `<CtaPill>` | Black pill with a mint arrow disc. The hero's Start/Continue. `HeroCard` now takes `cta`. |
| **Hero ribbon** | `.sx-hero` (Minimal) | Lilac edge peeking above, mint edge below, like a stack of cards. |
| **Stat tile** | `<StatTile href unit>` | Adds a ↗ corner link and a small unit after the number ("Total", "days"). Home has three: Missions, XP, Streak. |
| **Slider** | `.sx-slider` / `<Slider value>` | Progress as a gradient fill (mint → lilac → purple) with a round knob on hatched track. Island progress uses it beside a big %. |
| **Activity card** | `.sx-act` / `<ActivityCard>` | Tinted art panel on the left, kicker, title, big number with unit; a round dark ↗ cut into the bottom-right corner. Used for My worlds. Locked = grey, no ↗. |
| **Chart tooltip** | `<BarChart tipIndex>` | Only one value shows, in a dark tooltip with a tail: today if it has missions, else the best day. |
| **Swipe pill** | `.sx-swipe` / `<SwipeButton>` | Long dark pill, Sollie disc on the left, `>>>` on the right. Welcome's "Get started". |
| **Round back** | `.sx-back` / `<RoundBack>` | Round back button for onboarding steps. |
| **Welcome** | `.welcome` (onboarding first step) | Tilted sticker card ("Welcome to Soltopia"), big Sollie, swipe pill, "practice only" note. **The welcome line is placeholder copy for ChatGPT to replace.** |

### Mission player and results (round 5, Minimal)

- **Big action** (`Got it`, `Check`, `Continue`, `Next: …`): black pill with a mint arrow disc (`<NextArrow />` in the button; Comic hides the disc and keeps its tactile button). Disabled = pale lilac with a white disc. Secondary actions are white pills.
- **Top bar:** round close and sound buttons, a thick hatched progress track with a mint → lilac → purple fill and a knob, phase chip coloured by phase (Learn mint, Practise lilac, Conquer purple).
- **Lesson and question cards:** white, 28px corners. Card art and the mentor's line sit on the world tint (`data-world` on `.mission`).
- **Mentor reaction:** a world-tinted panel above the question, the mood face and a white bubble.
- **Answers:** soft lilac rows with a lettered disc (A, B, C). Right = mint block with ✓, wrong = pink block with ✕.
- **Feedback sheet:** colour block (mint or pink) with 32px top corners, Sollie big, a dark verdict pill ("Correct!" / "Not quite!"), his roast in a white bubble, the explanation on a light panel. CoinGecko source line unchanged.
- **Results:** a lilac stage with the "Mission cleared!" sticker (one word highlighted), Sollie and the mentor big; then three stat tiles (stars with first-try count, XP earned with total, streak), the XP lines and the actions. All from the run's score and the save.

### Daily Rival (round 5, Minimal)

- **Lobby:** a dark VS card. Eyebrow in mint, "Beat today's score" with one word highlighted, your avatar (mint ring) VS Nathalie (pink ring, "Fictional rival" tag), her line, and the score to beat in a pill. Under it the black Play pill, then three record tiles (won, lost, drawn) from `rivalTally`. Arnold, the facts and "Data powered by CoinGecko" stay.
- **Run:** uses the mission player styles above; Nathalie reacts in the tinted panel.
- **Result:** the same dark card with the outcome sticker, both scores (the winner's block turns mint), Nathalie's reaction art and line; then question-by-question rows, XP lines and a black Done pill.

### World screen below the stage (round 5, Minimal)

- **Blurb:** a white rounded card under the stage.
- **Skip test:** a lilac block with a white icon badge and a black pill with the arrow disc.
- **Path:** the current path layout stays (the bear-style coin path is on hold). Stops are flat coins with a darker bottom edge: purple = open, mint with ✓ = done, pale lilac with a lock = locked, butter with a crown = mastery. Kit icons replace the emoji in both themes. Current stop: mint halo, black "Start" pill, dark label. Other labels are white pills. The flat world wash and the faint scene stay.

### Skip test (round 5, Minimal)

Reuses the results stage: a lilac panel with the "Skip test" sticker and Sollie big. The intro shows the world name highlighted and three tiles with the real rules (80% first try, the real-data step, one try a day), the rules list and a black Start pill. The result shows "Test passed!" or "Not this time", tiles for first-try score, the real-data step and XP, the note and a black pill back to the world or on to the next one. The test run uses the mission player styles.

Icons (`Icon` in `kit.tsx`) are flat UI glyphs on a 24-unit grid: nav icons are line icons in `currentColor`; tile icons are filled with an ink outline. They are UI, not character art.

## Home screen

Order on phones: greeting → Continue hero → three stat tiles (missions, XP, streak) → Island progress → Your week → My worlds → Daily Rival → pill nav.
Desktop (≥900px, max 1080px wide): a 3-column grid. Greeting across the top; hero (2 cols) beside the stacked tiles; week (2 cols) beside Island progress and the rival card; worlds across the bottom, 3 per row.

Data sources, all real:

| Block | Comes from |
|---|---|
| Greeting, island % | Profile name; cleared ÷ playable missions (story + mastery) across live worlds (`src/lib/home.ts`) |
| Streak | `liveStreak()` |
| Continue hero | `computeUnlocks().next`, its world and mentor. "Start" before the first clear; an "all cleared" card when nothing is left. |
| Missions tile | Cleared ÷ playable missions |
| XP tile | `p.xp`, today's XP vs the daily goal |
| Your week | New per-day log `missionDays` (missions finished per local day, replays included). Older saves are rebuilt from what the records prove (first clear and latest run per mission); runs in between left no trace and are not guessed. Empty state when the week is empty. |
| My worlds | Story missions cleared per world, mastery, unlock state; faces of the mentors you've met |
| Daily Rival | Today's record and the win/loss tally from `p.rival` |
