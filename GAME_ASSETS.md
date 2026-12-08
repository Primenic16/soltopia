# Soltopia — full game-asset list

Written 2026-12-08. Replaces the asset part of `PROPS_CHATGPT.md`. Style rules are the same (section 1 of that file): flat cartoon sticker style, thick plum outlines #3A1F4D, the app palette, no text, no crypto clichés, isolated on plain white so we can cut them out.

**Where the ideas come from**
- **Duolingo:** one round platform per lesson that you press like a button. Special stops break the rhythm (chest, practice, trophy). A unit banner every few stops. The character stands beside the path. Streak flame, gems and hearts. Leagues. Daily quests.
- **CodyCross:** you travel from world to world, and each world has its own background, its own coloured tiles and its own collectibles. You get a big moment when a new world unlocks. A collection book fills up as you go.

**How to read the table**
- **ID** is the file name. It goes in `art/assets/<ID>.png`.
- **States** = how many versions of one item to draw.
- **P** is priority: 1 = needed for the demo, 2 = soon after, 3 = nice to have.
- **Size** is the shown size on a phone. Draw at least 4× bigger.

---

## A. Path stops (the platforms you walk on) — most important

Each stop is a **round island-platform** seen from 3/4 above, about 1.4× wider than tall. It is thick like a cookie, so you can see its side wall. On top is a flat surface where the icon or button sits.

There is one family per land. Each land has the same shapes in its own material. Draw every one in **4 states**:
- **locked:** pale and greyed, with a small padlock.
- **current:** bright, with a glowing rim.
- **done:** bright, with a mint ring.
- **pressed:** squashed 6% down.

| ID | What | Notes | P |
|---|---|---|---|
| `stop_bazaar_*` | Wooden market-crate disc, purple striped cloth edge | Port Louis market | 1 |
| `stop_lifeguard_*` | Sand disc with a ring of tiny shells, rope edge | beach | 1 |
| `stop_lighthouse_*` | Grassy cliff-top disc with grey stone side | Le Morne | 1 |
| `stop_dunes_*` | Disc of rainbow-striped earth layers (purple, pink, orange, yellow, mint, blue) | Chamarel | 1 |
| `stop_crater_*` | Dark volcanic rock disc with glowing mint cracks | Trou aux Cerfs | 1 |
| `stop_face_lesson` | Top-cap icon: candle stick with a star | sits on any disc | 1 |
| `stop_face_challenge` | Bigger top-cap: chart with a magnifier, gold rim | Chart Challenge, every 5th stop | 1 |
| `stop_face_live` | Top-cap: lightning bolt, sky-blue glow | Rug or Legit, Replay, Live Rounds | 1 |
| `stop_chest_*` | Treasure chest stop: closed, shaking, open with sparkles | Duolingo-style reward break, 1 per unit | 2 |
| `stop_practice` | Small dumbbell-free practice stop: a rolled map on a stand | review old lessons | 2 |
| `stop_trophy_*` | Gold trophy on a pedestal: locked / won | end of each land | 1 |
| `stop_gate_*` | A land gate: two carved posts with a blank banner, closed / open | between lands | 2 |
| `stop_shadow` | Soft oval shadow under each stop | 1 file, reused | 1 |

## B. Path pieces (between the stops)

| ID | What | P |
|---|---|---|
| `path_dots_<land>` | Trail of 3 stepping stones in that land's material (wood, shells, flat rocks, rainbow pebbles, lava stones) | 1 |
| `path_bridge` | Small wooden bridge over a stream (lighthouse and dunes lands) | 3 |
| `path_steps` | Stone steps going up (crater land) | 3 |
| `path_sign_blank` | Wooden signpost with a blank board (we write unit names on it) | 2 |
| `unit_banner_<land>` | Wide ribbon banner in land colours, blank, 3 states: locked / current / done | 1 |

## C. Plants and nature (the side decoration)

There are about 6 per land. They get scattered down both sides of the path. Draw each in 2–3 sizes. Each sits on its own shadow.

| ID | What | Land | P |
|---|---|---|---|
| `plant_palm_a/b/c` | Coconut palms: straight, bent, double | bazaar, lifeguard | 1 |
| `plant_hibiscus` | Hibiscus bush, red and pink flowers | all | 1 |
| `plant_bird_of_paradise` | Strelitzia (orange and blue) | dunes, crater | 2 |
| `plant_banana` | Banana plant with a hanging bunch | bazaar | 2 |
| `plant_sugarcane` | Clump of sugar cane | lighthouse, crater | 1 |
| `plant_fern` | Tree fern | crater, dunes | 2 |
| `plant_flamboyant` | Flame tree with red crown | bazaar, lighthouse | 2 |
| `plant_pandanus` | Screwpine with stilt roots | lifeguard | 3 |
| `plant_succulent` | Coastal succulents and sea grass | lifeguard, lighthouse | 3 |
| `flower_daisy_set` | 6 tiny flowers (white, pink, yellow, lilac) | all | 1 |
| `rock_set` | 5 rounded rocks, grey and lavender | all | 1 |
| `shell_set` | Shells, starfish, coral bits | lifeguard | 2 |
| `crystal_set` | Mint glowing crystals in 3 sizes | crater | 2 |
| `paint_splash_set` | Paint puddles and dropped brushes | dunes | 3 |

## D. Land props (small things that tell the place)

| ID | What | Land | P |
|---|---|---|---|
| `prop_fruit_crate` | Crate of mangoes, pineapples, lychees | bazaar | 2 |
| `prop_spice_sacks` | 3 open sacks of coloured spice | bazaar | 2 |
| `prop_bunting` | String of triangle flags (no letters) | bazaar | 2 |
| `prop_pirogue` | Colourful Mauritian fishing boat | bazaar, lifeguard | 2 |
| `prop_umbrella_towel` | Beach umbrella + striped towel | lifeguard | 2 |
| `prop_safety_flags` | Red/yellow, yellow, red flags (the flag lesson) | lifeguard | 1 |
| `prop_lifebuoy` | Lifebuoy on a post | lifeguard | 2 |
| `prop_telescope` | Brass telescope on a tripod | lighthouse | 2 |
| `prop_bench` | Wooden bench | lighthouse | 3 |
| `prop_easel` | Easel with a blank canvas | dunes | 2 |
| `prop_paint_pots` | Paint pots and brushes | dunes | 2 |
| `prop_satellite` | Small satellite dish | crater | 2 |
| `prop_screen` | Friendly monitor showing simple candle bars, no numbers | crater | 2 |

## E. Wildlife (ambient, animated later)

Plain animals, cute eyes, no clothes and no talking. These are not cast members.

| ID | What | P |
|---|---|---|
| `fx_fody` | Red fody bird (Mauritius), sitting and flying | 3 |
| `fx_kestrel` | Mauritius kestrel gliding | 3 |
| `fx_gecko` | Blue-day gecko on a rock | 3 |
| `fx_crab` | Little beach crab | 3 |
| `fx_dolphin` | Dolphin jumping (seen at sea from the island map) | 3 |
| `fx_butterfly` | 2 butterflies | 3 |
| `fx_tortoise` | Giant tortoise (nod to the old island fauna) | 3 |

## F. Island map (level 1)

| ID | What | P |
|---|---|---|
| `map_island` | **Done.** Painted on the true coastline (`art/map/`) | 1 |
| `map_cloud_a/b/c` | Fluffy cloud stickers that cover lands you haven't reached (3 shapes) | 1 |
| `map_pin_frame` | Round pin frame (wood + plum outline) for the teacher face, 3 states | 1 |
| `map_flag_done` | Little mint flag planted on a finished land | 1 |
| `map_seaplane` | Ravi's seaplane flying over the lagoon (gift drops) | 2 |
| `map_sollie_token` | Sollie as a small board-game token (top-down, on a base) | 2 |
| `map_unlock_burst` | Sparkle and confetti burst when the clouds lift (CodyCross "new world" moment) | 2 |

## G. Land scenes (level 2)

| ID | What | P |
|---|---|---|
| `scene_bazaar` … `scene_crater` | **Done.** Header scene for each land, plain ground at the bottom | 1 |
| `ground_tile_<land>` | Seamless repeating ground texture (grass, sand, rainbow sand, lava grass) for the long path below the scene | 2 |
| `scene_end_<land>` | Bottom scene for each land: the way out to the next land (gate, boat, mountain path) | 3 |

## H. Rewards and economy (Duolingo-style)

| ID | What | P |
|---|---|---|
| `icon_streak` | Climbing-mountain streak icon: idle / lit / frozen | 1 |
| `icon_xp` | XP sparkle star | 1 |
| `icon_shield` | Shield (streak protection, like hearts): full / broken | 1 |
| `icon_shell_gem` | Seashell currency, the "gems" (not a coin) | 2 |
| `chest_set` | Reward chests: wood, silver, gold, rainbow; closed and open | 2 |
| `badge_land_<land>` | One collectable badge per land (round, landmark inside) | 2 |
| `badge_unit_frame` | Blank badge frame for unit stickers | 3 |
| `sticker_book` | Collection album cover + empty page (CodyCross-style collectibles) | 3 |
| `trophy_league_*` | League trophies: shell, coral, pearl, lagoon, volcano | 3 |
| `quest_icons` | Daily quest icons: lessons done, perfect lesson, chart challenge | 2 |
| `confetti_set` | Confetti pieces in the palette | 1 |

## I. Lesson screen

| ID | What | P |
|---|---|---|
| `lesson_card_bg_<land>` | Soft lesson-card background in each land's colours | 2 |
| `answer_tile` | Answer button: idle, picked, right, wrong | 2 |
| `chart_frame` | Chart challenge frame (paper on a clipboard) | 2 |
| `tool_pen` / `tool_ruler` | Drawing tools for the chart challenge | 2 |
| `progress_bar_pieces` | Progress bar ends and fill | 3 |

## J. App UI

| ID | What | P |
|---|---|---|
| `tab_icons` | Learn, Daily Chart, Leagues, Profile: on / off | 2 |
| `btn_map` | Island map button | 2 |
| `logo_soltopia` | Hand-lettered logo with Sollie (no fonts) | 1 |
| `splash` | Loading screen: Sollie on the island | 2 |

---

## How to ask ChatGPT

- One sheet per image. Put **one family per sheet**, for example "all 4 states of `stop_bazaar`" or "the 6 bazaar plants".
- Use a grid on plain white with the same scale inside a sheet.
- Paste the style rules, then this line: *"Make sheet: <IDs from the table>. Each item separate on white, evenly spaced, no text."*
- Order:
  1. A (stops)
  2. C (plants)
  3. F clouds/pins
  4. H rewards
  5. B path
  6. D props
  7. I, J
  8. E wildlife last
- After each sheet:
  - Cut it out with `tools/` (background removal).
  - Check the outlines are plum, not black, and that there is no text.
  - Name the files by ID.
