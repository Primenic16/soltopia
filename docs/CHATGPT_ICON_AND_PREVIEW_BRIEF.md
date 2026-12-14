# Brief for ChatGPT: Soltopia app icon and link preview (2026-12-14)

The owner wants ChatGPT to draw these two pieces. Attach Sollie's approved art (`art/characters_2d/sollie.png`) and the logo (`art/source/logo/final_4k/logo_67_4k.png`) as references. Don't redesign Sollie: same face, blue feathers, pink-purple crest, purple sunglasses, yellow beak with a plum tip, mint shirt.

## 1. App icon (owner: "build the icon, put sollie in it")

- Sollie's head and shoulders, face big and centred. It must read at 48px.
- Background: flat Solana purple to mint, or the logo's purple (#5c2ebe to #7b3cf0). A small gold $TOPIA coin accent is optional (the coin from logo 67).
- No text, no letters.
- Square, 1024×1024 or bigger, PNG.
- Keep Sollie's face and crest inside the centre 66% circle, so Android can crop it round.
- Please deliver two files:
  - the full icon on its background;
  - Sollie alone on a plain flat green background (#00ff00), so we can cut him out cleanly.
- 2 to 3 variations, so the owner can pick.

## 2. Link preview image (what X shows under a shared link)

- 1200×630, PNG.
- The Soltopia logo (logo 67) big and centred on the logo purple, with Sollie waving at one side.
- Nothing important within 60px of the edges.
- No other text than the logo.

## After ChatGPT

Claude cuts and checks the edges, then makes every size:
- favicon and PWA 192 / 512 / maskable
- apple-touch-icon
- Android adaptive foreground + background
- iOS 1024 with no transparency
- the link-preview tag

The old icons get archived, and the files go to the Capacitor session (`hackathon/soltopia-mobile`).
