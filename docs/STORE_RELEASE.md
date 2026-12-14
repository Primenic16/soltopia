# Soltopia in the stores (Capacitor)

Google Play first, then the Apple App Store. Branch: `capacitor` (cut from `ui-style-system`).

## How the app is built

**Approach: (b) the UI ships inside the app as a static export, and the app calls the hosted API over HTTPS.**

```
phone app (Capacitor)                       Cloudflare Worker (free plan, OpenNext)
  out-mobile/  static HTML/JS/art   ──►      /api/market, desk, rival, challenge, quest,
  native: splash, status bar,       HTTPS    billboard, achievement   (CoinGecko key lives ONLY here)
  haptics, back button, reminder
```

- `npm run mobile:build` runs `next build` with `SOLTOPIA_TARGET=mobile`. That turns on `output: "export"` and builds only `.tsx` files (`pageExtensions`), so no `route.ts`, no proxy and no server code can end up in the app. The build goes to `out-mobile/`, which is git-ignored.
- `NEXT_PUBLIC_API_BASE` is the hosted server's address, for example `https://soltopia.vercel.app`. All app fetches go through `src/lib/api.ts`. On the website the base is empty, so nothing changes there.
- `src/proxy.ts` adds CORS to `/api/*`, but only for the app's own origins (`https://localhost` on Android, `capacitor://localhost` on iOS). Other sites get no CORS headers.
- Cache Components can't be used with a static export, so the store build turns them off and swaps `src/lib/campaign/load.ts` for its `load.static.ts` twin through a Turbopack alias. The two files must keep the same exports.

### Hosting: Cloudflare Workers (owner's pick, 2026-12-11)

The website and `/api` run on a Cloudflare Worker through the free OpenNext adapter (`@opennextjs/cloudflare`).

- **Why Cloudflare:** the free plan allows commercial use, and Vercel's free Hobby plan doesn't. Free limits: about 100k requests a day. The API mostly waits on CoinGecko, and waiting doesn't count toward CPU time.
- **No disk on a Worker:** the daily quest's lessons are packed into the Worker at build time (`scripts/bundle-content.mjs` → `src/lib/campaign/content.generated.json`, git-ignored), and `load.worker.ts` is swapped in for `load.ts` (`SOLTOPIA_TARGET=cloudflare`). It reads them through the same validator.
- **Cache:** Workers KV, which is free with no card. R2 would need a payment method. KV holds the prebuilt pages and the `"use cache"` market data. One deploy writes about 108 KV entries, and the free plan allows 1,000 writes a day, so that's about 9 deploys a day.
- **Adapter warnings:** OpenNext flags our CORS proxy (`src/proxy.ts`) and Cache Components as not fully supported yet. Both were tested in the local Workers runtime (`npm run cf:preview`): every page and every API returned 200, with no errors in the log. Test again after upgrading Next or OpenNext.

```bash
npm run cf:build          # bundle lessons + build the Worker (.open-next/)
```

```bash
npm run cf:preview        # run it locally in workerd on :8787 (reads the key from .dev.vars, git-ignored)
```

```bash
npx wrangler login        # once, opens the browser: the owner signs in
```

```bash
npx wrangler secret put COINGECKO_API_KEY    # paste the key when asked; it is stored encrypted at Cloudflare
```

```bash
npm run cf:deploy         # first deploy also creates the KV namespace; prints the https://soltopia.<account>.workers.dev URL
```

Then build the app against it: `SOLTOPIA_TARGET=mobile NEXT_PUBLIC_API_BASE=https://soltopia.<account>.workers.dev npm run mobile:build && npx cap sync`. `COINGECKO_API_PLAN` is set to `pro` in `wrangler.jsonc`, to match the key.

### Why not (a), a remote URL in a shell?

| | (a) Shell loads the hosted site | (b) Bundled UI + hosted API (chosen) |
|---|---|---|
| Apple 4.2 "minimum functionality" | High risk: this is the classic "repackaged website" rejection | Lower risk: the app's content and art ship in the binary, and native features are added |
| Offline or bad network | Blank screen | Lessons, map, art and progress still work; only live-data screens need the network |
| Start-up speed | Network round trip before anything shows | Instant, from local files |
| Updates | Every web deploy reaches the app at once | UI changes need a store update (live data still updates) |
| Key safety | Safe (server-side) | Safe (server-side); verified that the key is not in `out-mobile/` |
| Work | Almost none | One build flag, the API base and CORS (done) |

The one cost of (b) is that UI changes ship through store review. Lesson content is JSON that is built into the pages, so a new lesson also needs an app update.

### Native touches (for Apple 4.2, and to make it feel like a game)

- Native splash: logo 67 on the splash purple. It fades straight into the web splash animation.
- Status bar: edge to edge, with dark icons. Notch and home-bar safe areas use the existing `env(safe-area-inset-*)` CSS together with `viewport-fit=cover`.
- Haptics: every game sound also buzzes (tap, select, correct, wrong, clear, level up), even when sound is muted.
- Android back button: goes back inside the game, and leaves the app from the first screen.
- Daily Rival reminder: a local notification at 18:00 every day. The app asks permission only after the player finishes their first Rival. Nothing leaves the phone, and there's no push server. The reminder is inexact on purpose, so the app doesn't need the exact-alarm permission.

## Everyday commands

```bash
npm run mobile:build      # static export into out-mobile/, calling the live API (override with NEXT_PUBLIC_API_BASE)
npx cap sync              # copy it into android/ and ios/
npm run mobile:assets     # regenerate icon + splash from logo 67 (tools/make_app_assets.py + @capacitor/assets)
npx cap open android      # Android Studio
npx cap open ios          # Xcode
```

To test against a local server on the Android emulator:

```bash
npx next start -p 3130
```

```bash
adb reverse tcp:3130 tcp:3130
```

```bash
SOLTOPIA_TARGET=mobile NEXT_PUBLIC_API_BASE=http://localhost:3130 npx next build && npx cap sync android
```

`http://localhost` is allowed from the app's `https://localhost` page because Chromium treats localhost as secure. A real release must use the HTTPS hosted API.

## What the owner has to do (Claude can't, and won't without your OK)

### Before the first build goes anywhere

1. **Host the API on Cloudflare.** Create a free Cloudflare account (no card needed) and run `npx wrangler login` once. Claude can then set the key as a secret, deploy and test it, but only after your OK. Never commit the key. Then build the app with `NEXT_PUBLIC_API_BASE` set to the Worker's https address.
2. **Confirm the app id:** `app.soltopia.game` in `capacitor.config.ts`. **It can never change after the first upload to either store.** Change it now if you want something else (it has to be a domain-style id you're happy to own).
3. **Privacy policy URL** (both stores require one). **Live: https://soltopia.live/privacy** (once the soltopia.live zone is active; until then https://soltopia.machineprime.workers.dev/privacy) (`src/app/privacy/page.tsx`). Contact: primeforgedevs@gmail.com (`CONTACT` in that file). Use the same address on the store listings. Keep the page true to the code. The original notes follow: It should say: progress is stored on the device; no account; no personal data collected; market data comes from CoinGecko through our server; an optional Solana wallet is used only to sign achievement proofs; there is no real money. It can be a page on the hosted site, e.g. `/privacy`.

### Google Play (first)

1. **Google Play Console account: $25, paid once.** You need ID verification. New personal accounts must run a **closed test with at least 12 testers for 14 days** before production access, so start this early.
2. **Signing:** create an upload keystore and keep it backed up and private (never in git). Use Play App Signing, which is the default.
   ```bash
   keytool -genkey -v -keystore soltopia-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
   ```
   Then build the bundle in Android Studio: Build > Generate Signed App Bundle (`.aab`).
3. **Store listing:** short description (80 characters), full description, the 512×512 icon (`assets/play_store_512.png`, Sollie, owner-locked 2026-12-14), a 1024×500 feature graphic, and at least 2 phone screenshots (Claude can make these from the emulator).
4. **Content rating** questionnaire (IARC). Answer: no gambling, no real-money purchases, no user-to-user chat. Educational.
5. **Data safety form:** this matches the privacy policy above. No data collected or shared, except that a wallet address is sent to the server when the player asks for an on-chain achievement proof.
6. **Financial features declaration.** Play asks every app about this. Answer that the app provides **no** financial services, no trading, no wallets holding funds and no crypto exchange; it is **educational**. Put this in the listing as well (see the framing below).
7. **Target audience:** 18+ is safest for crypto topics; the game is still friendly in tone.

### Apple App Store (after Play)

1. **Apple Developer Program: $99 a year.** A Mac with Xcode is needed (this one has it).
2. Run `npx cap add ios`, set the team and signing in Xcode, and archive. Upload with Xcode or Transporter.
3. App Store Connect: privacy policy URL, the **App Privacy** labels (same answers as Data safety), age rating (choose 17+ or 18+ for crypto topics), and screenshots for 6.9" and 6.5" iPhones (plus iPad if iPad is supported).
4. **Guideline 3.1.5 (crypto)** and **4.2 (minimum functionality).** In review notes, explain that it is an educational game, $TOPIA points have no value and can't be bought, sold or withdrawn, there is no trading or real money, and live CoinGecko data is used only for practice questions. List the native features (haptics, reminders, offline lessons).

### Crypto-education framing (use the same wording everywhere)

> Soltopia is a game that teaches how crypto markets and charts work. It uses real, live market data from CoinGecko for practice questions only. There is no real money, no trading and nothing to buy. $TOPIA are in-game points with no real-world value. Nothing in the app is financial advice.

Use this in the store descriptions and the review notes. The app has no single About screen with this text yet; it would be worth adding one to the Me page (the UI session owns that screen).

## Status (2026-12-11)

- Done: Capacitor 9 (`@capacitor/core`, `cli`, `android`, `ios`, plus app, haptics, splash-screen, status-bar and local-notifications), `capacitor.config.ts`, the `android/` and `ios/` projects, the icon, the splash and the notification icon from logo 67, the static export build, the API base and CORS. The app is portrait only on phones. The web build and all 138 tests pass.
- Android (Pixel 8 emulator, Android 17 / API 37): the debug APK installs and runs. Splash, onboarding and Home work, and the live CoinGecko board loads through the API. `/api/rival`, `/api/desk`, `/api/market/candles` and `POST /api/quest` all return 200 from inside the app. Safe areas measure 51 px top and 24 px bottom, and the nav clears the home bar. The status-bar strip and icon colour follow the screen. Back on the first screen minimises the app.
- On Android 12 and later, the system launch screen shows the app icon on purple (an Android rule), and then the web splash with the full logo plays.
- iOS: the platform has been added and is portrait only, but it hasn't been run in the Simulator yet (Play first).
- **Live on Cloudflare (deployed with the owner's OK): https://soltopia.machineprime.workers.dev**, and **https://soltopia.live** once its zone is active (custom domain in `wrangler.jsonc`; www.soltopia.live redirects to soltopia.live/play). The store app calls the API on workers.dev and shares soltopia.live links (`NEXT_PUBLIC_SITE_URL` in `mobile:build`).
  - The website and every API return 200 (about 0.05 s), and the quest POST works.
  - CORS admits only the app's origins, and the CoinGecko key appears in no response.
  - The key is a Worker secret. KV namespace `soltopia-cache` holds the cache.
- The Android app now calls the live API by default (`npm run mobile:build`), and the emulator shows live CoinGecko prices from it over the internet.
- To redeploy after changes: `npm run cf:build && npm run cf:deploy`. The key stays set.
- The privacy policy is live at `/privacy`, with primeforgedevs@gmail.com as the contact.
- Not done: signing, store accounts and the listing screenshots. All of these need your OK or your accounts.
