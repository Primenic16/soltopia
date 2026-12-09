# Soltopia: sounds, animation and UI scout (2026-12-09)

**Free only (owner's rule, 2026-12-09):** nothing paid, no trials, no premium tiers.

The app has **no sounds and no animation library yet**, so this is a shortlist of free assets that are safe to ship in a hackathon entry.

Nothing has been downloaded. Before we ship anything, open each licence page and keep a copy of it in `docs/licences/`.

## 1. Sounds

| Source | What's in it | Licence | Use it for |
|---|---|---|---|
| **[Kenney: Interface Sounds](https://kenney.nl/assets/interface-sounds)** | 100 clicks, snaps, confirms and pops | CC0 (no credit needed) | **Main pick.** Button taps, select, confirm, back |
| **[Kenney: UI Audio](https://www.kenney.nl/assets/ui-audio)** | 50 clicks, rollovers and switches | CC0 | Toggles, match-tile taps |
| **[Kenney: Music Jingles](https://kenney.nl/assets/music-jingles)** | 85 short jingles, 5 instruments | CC0 | Correct answer, mission clear, level up, streak |
| [Mixkit: interface](https://mixkit.co/free-sound-effects/interface/) and [game](https://mixkit.co/free-sound-effects/game/) SFX | Hand-picked game and UI sounds | Mixkit Licence: commercial use, credit optional | Coin chime, "whoosh" between screens |
| [Pixabay sound effects](https://pixabay.com/service/faq/) | Huge catalogue | Pixabay Licence: commercial use, no credit; you may not resell the raw files | Tropical ambience, waves, birds for world maps |
| [OpenGameArt: 51 UI sounds](https://opengameart.org/content/51-ui-sound-effects-buttons-switches-and-clicks) | Buttons, switches, clicks | Check each file | Backup only |

**Avoid:** anything marked CC BY-NC (no commercial use), and "free" itch.io packs without a clear licence file.

### Sounds we need (about 12)

- **Taps:** tap, select tile, deselect.
- **Answers:** correct, wrong (soft, not harsh), hint.
- **Progress:** streak +1, XP tick, mission clear jingle, level up fanfare, world unlock.
- **Live data:** Arnold "data loaded" blip.
- **Island:** one gentle background loop for the world map, off by default.

## 2. Animation

| Tool | What it does | Licence | Verdict |
|---|---|---|---|
| **[Motion](https://motion.dev)** (formerly Framer Motion) | React animations: springs, page transitions, tile shuffles, list reorder | MIT | **Main pick.** Fits Next.js and our exercises (match, order, fill) |
| **[canvas-confetti](https://github.com/catdad/canvas-confetti)** | Tiny confetti burst | Open source; check the LICENSE file before shipping | Mission clear, level up, skip test passed |
| [GSAP](https://webflow.com/blog/gsap-becomes-free) | Pro timeline animation, now 100% free incl. all plugins | Free standard licence (only no-code animation builders need permission) | Only if we need complex sequences, e.g. the island intro |
| [Rive](https://rive.app/runtimes) | Interactive character animation (blinking, reacting) | Runtime MIT; free exports show a Rive splash | **Skip for now:** the free plan stamps a Rive splash on exports |
| [LottieFiles free animations](https://lottiefiles.com/free-animations/licence) | Ready-made animated icons (stars, fire, trophy) | Lottie Simple Licence: commercial use OK; reading on credit differs, so credit the author to be safe | Streak flame, star burst, loading spinner. **Free public files only, never "Premium"** |

**Rules:**
- Respect the phone's "reduce motion" setting: animations shrink to fades.
- Keep each animation under 400 ms, except celebrations.

## 3. Playing sound in the app

- **[use-sound](https://joshwcomeau.com/react/announcing-use-sound-react-hook/)** (React hook on top of Howler.js): plays all UI sounds from **one sprite file**, so it's one download and plays instantly. The original is "semi-maintained"; a maintained fork exists (`@mrmartineau/use-sound`).
- The alternative is about 40 lines of our own Web Audio code with no dependency. This is my pick for a hackathon: less to break.
- **Sound rules:**
  - A mute button on the top bar, remembered on the device.
  - Sounds start only after the first tap, as browsers require.
  - Keep each sound quiet and short.
- **Haptics:** a tiny buzz on Android works through the Vibration API. **iPhone Safari does not support it** ([caniuse](https://caniuse.com/vibration)), so treat it as a bonus that silently does nothing there.

## 4. UI/UX references (look, don't copy)

| Reference | Why |
|---|---|
| [Game UI Database](https://www.gameuidatabase.com) | 55,000+ game screens and videos: menus, reward screens, maps, level-up. Filter by "mobile" and "casual" |
| [Duolingo: streak milestone animation (official blog)](https://blog.duolingo.com/streak-milestone-design-animation/) | How they time celebrations. Every animation has a "beat", even with no sound |
| [Duolingo design guide (Blake Crosley)](https://blakecrosley.com/guides/design/duolingo) | Chunky 3D buttons: a thick darker bottom edge that flattens on press. We already do this |
| [Apple: Behind the Design, Duolingo](https://developer.apple.com/news/?id=jhkvppla) | Character-led feedback, the same idea as our mentors |
| [Kenney: UI Pack](https://opengameart.org/content/ui-pack) (CC0) | Free buttons, panels, sliders and ticks. Only for quick mock-ups: ChatGPT owns the real art |

## 5. My suggested plan

1. **Sound:** pick about 12 sounds from Kenney (Interface Sounds and Music Jingles), all CC0. Add a mute button. Wire them into correct, wrong, tap and mission clear.
2. **Motion:** add the Motion library. Animate:
   - answer feedback (correct pops, wrong shakes)
   - XP counting up
   - mission cards sliding in
3. **Celebrations:** confetti on mission clear and level up.
4. **Later:** animated mentors, with a free tool only (not Rive's free plan, because of its splash).

Nothing in this list needs a paid plan or an API key.
