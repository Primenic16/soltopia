# Soltopia style bible

The rulebook for every image and screen in Soltopia. Read it before any prompt, redraw or layout change.
Locked by the owner on 2026-12-10. Where an older brief (`CHATGPT_WORLDS_BRIEF.md`, `CHATGPT_REACTIONS_BRIEF.md`, the comic sheets) says something different, **this file wins**.

## 1. The look: flat 2D

- **Simple flat 2D vector. No outlines.** Shapes are separated by colour, never by an ink line.
- **Flat colours with one soft shade:** each colour gets one lighter or darker tone for form. No gradients inside objects, no texture, no painterly or 3D rendering.
- **Rounded, simplified forms.** Readable at phone size.
- **Reference for everyone: Bernie** (`art/characters_2d/bernie.png`): his proportions, head-to-body ratio and level of simplification. Each character keeps their own build, face and identifying details.
- **Personality, not smiles.** The cast must not all smile. Each pose shows that character's attitude, at its own angle ("they are all smiling and it breaks the vibe", "vary their poses, make them dynamic").
- **Varied bodies and faces.** Every character has a different face shape, build and height.
- **Hands:** five countable digits. Crop and check every hand before keeping an image.
- **No AI artefacts:** no melted watches, mushy props or gibberish text.
- **No text in art.** No letters, numbers, logos or readable signs. The game sets all text.

### The palette

The game's colours. Every image uses them as accents, on top of its character's or world's own colours.

| Colour | Hex |
|---|---|
| Solana purple | `#9945ff` |
| Deep purple | `#6b23c9` |
| Lilac | `#b8a2ff` to `#efe8ff` |
| Mint | `#14f195` |
| Sky blue | `#4fb8ff` |
| Gold | `#ffc94d` |
| Cream | `#fffaf0` |
| Ink (UI only, never an outline in art) | `#1c1030` |

## 2. The cast

Main poses: `art/characters_2d/<name>.png`. Expressions: `moods/<name>_<mood>.png`. Whole cast side by side: `lineup.jpg`. The tables in `art/characters_2d/README.md` list each pose and expression.

### Sollie the dodo (mascot, the guide who roasts you)

- **Body:** fluffy blue feathers; a pink-to-purple crest; a yellow beak with a dark plum tip.
- **Glasses:** round purple glasses.
- **Clothes:**
  - mint island shirt with a blue wave print;
  - lilac tee;
  - purple shorts with a drawstring;
  - mint and purple sandals.
- **Attitude:** cheeky. He waves, roasts you, and wipes sweat when you fail.

### Arnold the gecko (the market-data friend)

- **Body:** lime-green gecko with yellow spots and big round eyes.
- **Clothes:** purple vest, khaki cargo shorts, sandals.
- **Prop:** always holds a tablet showing a chart.
- **Attitude:** calm, helpful, factual.

### Ellie, World 1 Crypto Basics: artist entrepreneur

- **Body:** warm tan skin; big curly brown hair; triangle earrings.
- **Headwear:** mint and lilac headscarf, with yellow sunglasses pushed up.
- **Clothes:**
  - purple apron-overall with full pockets (brushes, phone);
  - mint sash;
  - cream cargo trousers;
  - purple sneakers.
- **Accessories:** yellow bangles.
- **Colours:** purple, mint, sunny yellow, white.
- **Attitude:** playful, winks.

### Bernie, World 2 Wallets and Safety: lifeguard

- **Body:** tall and very muscular; dark brown skin; long locs with red and yellow beads; full beard; tribal shoulder tattoo.
- **Headwear:** red sunglasses on his head.
- **Clothes:** red swim shorts with a white cross; red slides.
- **Gear:** yellow whistle on a red lanyard; red rescue can; red belt pouch; black watch.
- **Colours:** red, yellow, white, turquoise.
- **Attitude:** serious about security. Frowns, rarely grins.

### Ali, World 3 Market Fundamentals: fisherman

- **Body:** long wavy dark hair; grey beard.
- **Headwear:** straw hat with a blue band.
- **Clothes:**
  - blue hibiscus shirt, open over a white tank;
  - tan cargo shorts;
  - navy sandals.
- **Accessories:** shell necklace; beaded bracelets.
- **Gear:** brown satchel; a towel; a net bag of fish.
- **Colours:** blue, white, straw yellow, tan.
- **Attitude:** big laugh, a born trader.

### Kim, World 4 Reading Charts: architect

- **Body:** purple hair in a messy bun with a yellow pencil stuck in it; round glasses.
- **Clothes:**
  - cream shirt;
  - brown vest;
  - rolled, ripped denim jeans;
  - brown work boots.
- **Gear:** tool belt with a tape measure and keys; blueprint rolls.
- **Accessories:** yellow bracelets.
- **Colours:** cream, purple, gold, denim blue.
- **Attitude:** clumsy and over-eager.

### Paul, World 5 Risk and Strategy: chess master

- **Body:** older man; white swept-back wavy hair; white beard.
- **Clothes:**
  - lilac shirt with a purple tie;
  - black waistcoat with a gold chain;
  - black trousers;
  - purple coat worn over his shoulder.
- **Accessories:** watch.
- **Prop:** a gold king.
- **Colours:** black, white, purple, gold.
- **Attitude:** proud, looks down his nose.

### Ravi, World 6 Solana and On-chain: on-chain explorer

- **Body:** spiky black hair with a mint headband; goatee; earrings.
- **Shades:** black, with mint lenses. Always on.
- **Clothes:**
  - black and purple hoodie with mint drawstrings;
  - black track pants with white stripes;
  - white sneakers.
- **Accessories:** mint bracelets.
- **Prop:** a phone that lights his face.
- **Colours:** black, purple, mint, white.
- **Attitude:** mysterious tech guy.

### Nathalie, the rival (players who chose male or other)

- **Body:** long wavy blonde hair; a red hibiscus in her hair; green eyes; gold hoop earrings.
- **Clothes:**
  - white crop top;
  - open red floral shirt;
  - white shorts with a brown belt;
  - red sandals.
- **Accessories:** an ankle bracelet.
- **Art:** half-body moods.
- **Attitude:** cocky. She warms up gradually as you progress (flirt levels 0-3, `src/content/rivalFlirt.ts`). Her lines must match her picture.

### Dario, the rival (players who chose female)

- **Body:** wavy brown hair.
- **Clothes:**
  - cream silk long-sleeved island shirt with a sparse leaf and hibiscus print, sleeves rolled up on the forearms;
  - charcoal vest.
- **Accessories:** watch with a mint strap on his LEFT wrist.
- **Art:** half-body moods, like Nathalie.
- **Attitude:** elegant and cocky. Same personality, flirt system and line structure as Nathalie.

### Outdated looks: never use for new work

These are kept only as identity references:

- the comic outlined sheets (`art/archive/old_characters/`);
- the "Nathalie style" v2 art (`public/art/v2/<mentor>/`).

## 3. World scenes (one per mentor)

**LOCKED 2026-12-10** (owner: "all those are super cool"). Prompts and v1 drafts: `art/source/worlds/flat/`. 4K masters: `art/source/worlds/flat/4k/`. Game files: `public/art/flat/worlds/<world>.webp`.

Each world opens on its mentor's home. The mentor stands in the scene and talks (`src/content/stages.ts`, `WorldStage.tsx`).

- **Same flat 2D look as the cast.** No outlines, flat colours plus one soft shade, simple rounded shapes. A scene must look like it was made by the same artist as `lineup.jpg`.
- **Quieter than the characters.** Slightly softer, lighter colours, so the mentor reads first. Far things get lighter and hazier (flat layers, not blur).
- **3:2 landscape.**
  - Keep the subject in the middle 60%: phones crop the sides.
  - Keep the lower third calm (floor, sand, water), because the speech bubble sits there.
  - Leave an open standing spot left of centre for the mentor, sized to the scene's perspective.
- **No people, animals or characters** in the scene. The game places the mentor.
- **Every world is a different kind of place:** different setting, camera, light and time of day. Never reuse another world's landmarks.
- **Crypto native, shown clearly.** Tap-to-pay pads, pixel-pattern pay screens (never a real QR code), glowing purple and mint coin tokens with an abstract hexagon or diamond mark (never a real logo), shape-only price boards (arrows, bars, candles), smart devices and LED strips. Each world gives this its own shape.

| World | Mentor | Place | Light |
|---|---|---|---|
| 1 Crypto Basics | Ellie | indoor art loft studio, mural, easels, "mint press" stamping art into tokens | late golden afternoon through tall arched windows |
| 2 Wallets and Safety | Bernie | lifeguard beach, red-yellow tower, flags, buoys, glowing padlock lockers, shield dome | bright midday |
| 3 Market Fundamentals | Ali | harbour fish market on a boardwalk, stalls, ice crates, boats, holographic price board | early morning |
| 4 Reading Charts | Kim | rooftop architect studio above the city, drafting tables, scaffolding, crane, towers rising and falling like a candlestick chart | crisp late morning, clear blue sky, sharp shadows |
| 5 Risk and Strategy | Paul | cliff-top chess garden, giant chessboard floor, stone pieces, hedges, sea far below | warm late afternoon, long shadows |
| 6 Solana and On-chain | Ravi | neon tech district at night, chained glowing block cubes, server towers, LED palms | night, neon purple and mint |

## 4. Resolution: 4K before locking

Owner rule (2026-12-10): **every picture is pushed to 4K before it is locked.**

- **Scenes:**
  - upscale 4x with Real-ESRGAN (`realesrgan-x4plus-anime`);
  - save a 3840x2560 PNG master;
  - the game file is a 3840x2560 webp.
- **Characters and props:**
  - upscale 4x;
  - cut out with `tools/cut_character.py` to 2048 px masters;
  - game files are 1440 px tall webp (door 1800); faces are 512 px, showing the whole head.
- **Check every cut-out on a dark background** for trapped key colour (closed gaps between shapes) before using it.

## 5. Mission paths (UI)

- **Paths are flat, like Duolingo.** No painted path backgrounds and no scene behind the path: a clean flat wash in the world's colours (owner, 2026-12-10).
- **Phone:**
  - The world scene with the mentor fills the top of the screen.
  - The path runs below in one centred column that never runs off the screen.
  - The mentor's flat cut-out pops in beside the path once, as a friendly marker.
- **Desktop:**
  - The scene and mentor stay pinned on the left, so the world is always there.
  - The path scrolls in its own column on the right.
- **Nodes:** round and chunky, purple for the current mission, mint when done, lilac when locked, gold for the mastery challenge. Labels sit on cream pills.

## 6. Content rules (every screen)

- No financial advice and no price predictions in any text.
- Don't invent new characters: the cast above is complete.
- Placeholder copy is marked as placeholder until the owner approves it.
