// Art slots for the redesign. Each slot has a stable id; when approved art
// arrives, put the file in public/art/v2/ and set `file`. Until then the UI
// shows a labelled placeholder of the right shape, so layout never changes.
// Do not point these at unapproved or generated-without-approval art.

export type AssetSlot = {
  id: string;
  what: string;
  /** width / height */
  ratio: number;
  /** Path under /public once approved, e.g. "/art/v2/mf-diorama.webp" */
  file?: string;
};

const slot = (id: string, what: string, ratio: number, file?: string): AssetSlot => ({ id, what, ratio, file });

export const ASSETS: Record<string, AssetSlot> = Object.fromEntries(
  [
    // Brand and character (existing approved Sollie art is reused until the new set lands)
    slot("brand.logo", "Soltopia official logo (logo 67: coin sun and gold wave coins, locked 2026-12-11)", 1200 / 751, "/brand/logo.webp"),
    // Whole head centred in a square, for round frames (owner 2026-12-11: "always center the whole face inside a circle").
    slot("sollie.face", "Sollie, face for round frames", 1, "/art/flat/sollie/avatar.webp"),
    slot("sollie.idle", "Sollie, flat 2D (locked 2026-12-10)", 924 / 1440, "/art/flat/sollie/idle.webp"),
    slot("arnold.idle", "Arnold the Gekko, flat 2D (locked 2026-12-10)", 1012 / 1440, "/art/flat/arnold/idle.webp"),
    slot("ellie.idle", "Ellie, artist entrepreneur, Crypto Basics mentor (Nathalie style, 2026-12-09)", 279 / 720, "/art/v2/ellie/full.webp"),
    slot("paul.idle", "Paul, chess master, Risk & Strategy mentor (comic redraw, locked 2026-12-09)", 264 / 720, "/art/v2/paul/full.webp"),
    slot("paul.face", "Paul, face", 1, "/art/v2/paul/face.webp"),
    slot("paul.happy", "Paul laughing", 384 / 266, "/art/v2/paul/happy.webp"),
    slot("paul.proud", "Paul proud, hand on heart", 384 / 285, "/art/v2/paul/proud.webp"),
    slot("paul.thinking", "Paul thinking", 384 / 253, "/art/v2/paul/thinking.webp"),
    slot("paul.worried", "Paul worried", 384 / 230, "/art/v2/paul/worried.webp"),
    slot("paul.welcome", "Paul welcoming you", 384 / 294, "/art/v2/paul/welcome.webp"),
    slot("kim.idle", "Kim, architect, Reading Charts mentor (v2 fixed sheet, 2026-12-09)", 314 / 720, "/art/v2/kim/full.webp"),
    slot("kim.face", "Kim, face", 1, "/art/v2/kim/face.webp"),
    slot("kim.happy", "Kim laughing", 331 / 384, "/art/v2/kim/happy.webp"),
    slot("kim.proud", "Kim proud, arms crossed", 382 / 384, "/art/v2/kim/proud.webp"),
    slot("kim.thinking", "Kim thinking", 258 / 384, "/art/v2/kim/thinking.webp"),
    slot("kim.worried", "Kim worried", 277 / 384, "/art/v2/kim/worried.webp"),
    slot("kim.wink", "Kim winking, fist up", 330 / 384, "/art/v2/kim/wink.webp"),
    slot("ellie.face", "Ellie, face", 1, "/art/v2/ellie/face.webp"),
    slot("ellie.happy", "Ellie cheering", 384 / 205, "/art/v2/ellie/happy.webp"),
    slot("ellie.thinking", "Ellie thinking, tablet and pen", 384 / 191, "/art/v2/ellie/thinking.webp"),
    slot("ellie.surprised", "Ellie surprised", 384 / 209, "/art/v2/ellie/surprised.webp"),
    slot("ellie.down", "Ellie fed up", 384 / 189, "/art/v2/ellie/down.webp"),
    slot("ellie.relaxed", "Ellie relaxed and proud", 384 / 219, "/art/v2/ellie/relaxed.webp"),
    slot("ali.idle", "Ali, fisherman, Market Fundamentals mentor (Nathalie style, 2026-12-09)", 283 / 720, "/art/v2/ali/full.webp"),
    slot("ali.face", "Ali, face", 1, "/art/v2/ali/face.webp"),
    slot("ali.happy", "Ali cheering", 384 / 286, "/art/v2/ali/happy.webp"),
    slot("ali.thinking", "Ali thinking", 384 / 238, "/art/v2/ali/thinking.webp"),
    slot("ali.idea", "Ali with an idea", 384 / 233, "/art/v2/ali/idea.webp"),
    slot("ali.worried", "Ali worried", 384 / 230, "/art/v2/ali/worried.webp"),
    slot("ali.welcome", "Ali welcoming you", 384 / 283, "/art/v2/ali/welcome.webp"),
    // 2026-12-09: art direction: human cast in Nathalie's style; the animal mentors are archived in public/art/archive/v2/animal_cast_2026-12-09.
    slot("ravi.idle", "Ravi, on-chain explorer, Solana and On-chain mentor (Nathalie style, 2026-12-09; replaces Flint)", 234 / 720, "/art/v2/ravi/full.webp"),
    slot("ravi.face", "Ravi, face", 1, "/art/v2/ravi/face.webp"),
    slot("ravi.happy", "Ravi cheering", 384 / 291, "/art/v2/ravi/happy.webp"),
    slot("ravi.thinking", "Ravi thinking", 384 / 307, "/art/v2/ravi/thinking.webp"),
    slot("ravi.idea", "Ravi with an idea", 384 / 274, "/art/v2/ravi/idea.webp"),
    slot("ravi.focused", "Ravi focused on his laptop", 384 / 242, "/art/v2/ravi/focused.webp"),
    slot("ravi.shocked", "Ravi shocked", 384 / 333, "/art/v2/ravi/shocked.webp"),
    slot("bernie.face", "Bernie, face", 1, "/art/v2/bernie/face.webp"),
    slot("bernie.happy", "Bernie cheering", 384 / 272, "/art/v2/bernie/happy.webp"),
    slot("bernie.thinking", "Bernie thinking", 384 / 260, "/art/v2/bernie/thinking.webp"),
    slot("bernie.stop", "Bernie saying stop", 384 / 249, "/art/v2/bernie/stop.webp"),
    slot("bernie.worried", "Bernie worried", 384 / 226, "/art/v2/bernie/worried.webp"),
    slot("bernie.proud", "Bernie, two thumbs up", 384 / 287, "/art/v2/bernie/proud.webp"),
    slot("bernie.idle", "Bernie, lifeguard, Wallets & Safety mentor (Nathalie style, 2026-12-09)", 264 / 720, "/art/v2/bernie/full.webp"),
    slot("sollie.correct", "Sollie reacting: right answer (flat 2D, 2026-12-10)", 1266 / 1440, "/art/flat/sollie/correct.webp"),
    slot("sollie.wrong", "Sollie reacting: wrong answer (flat 2D, 2026-12-10)", 1068 / 1440, "/art/flat/sollie/wrong.webp"),
    slot("sollie.levelup", "Sollie celebrating a cleared mission (flat 2D, 2026-12-10)", 1209 / 1440, "/art/flat/sollie/levelup.webp"),
    slot("sollie.hint", "Sollie giving a tip (flat 2D, 2026-12-10)", 1192 / 1440, "/art/flat/sollie/hint.webp"),
    slot("rival.portrait", "Nathalie, your rival (Daily Rival), portrait (locked 2026-12-09)", 1, "/art/v2/nathalie/face.webp"),
    slot("rival.full", "Nathalie, full body, pointing at you", 274 / 720, "/art/v2/nathalie/full.webp"),
    slot("rival.laugh", "Nathalie laughing: she beat you", 384 / 245, "/art/v2/nathalie/laugh.webp"),
    slot("rival.sulk", "Nathalie sulking: you beat her", 384 / 234, "/art/v2/nathalie/sulk.webp"),
    slot("rival.mock", "Nathalie mocking, tongue out", 384 / 228, "/art/v2/nathalie/mock.webp"),
    slot("rival.confused", "Nathalie puzzled: a draw", 384 / 222, "/art/v2/nathalie/confused.webp"),
    slot("rival.smug", "Nathalie smug, arms crossed", 384 / 294, "/art/v2/nathalie/smug.webp"),
    // Mentors in flat 2D (locked 2026-12-10, see docs/STYLE_BIBLE.md).
    slot("flat.ellie.full", "Ellie (flat 2D): full", 330 / 720, "/art/flat/mentors/ellie/full.webp"),
    slot("flat.ellie.hello", "Ellie (flat 2D): hello", 648 / 720, "/art/flat/mentors/ellie/hello.webp"),
    slot("flat.ellie.think", "Ellie (flat 2D): think", 546 / 720, "/art/flat/mentors/ellie/think.webp"),
    slot("flat.ellie.cheer", "Ellie (flat 2D): cheer", 706 / 720, "/art/flat/mentors/ellie/cheer.webp"),
    slot("flat.ellie.wrong", "Ellie (flat 2D): wrong", 617 / 720, "/art/flat/mentors/ellie/wrong.webp"),
    slot("flat.ellie.proud", "Ellie (flat 2D): proud", 693 / 720, "/art/flat/mentors/ellie/proud.webp"),
    slot("flat.ellie.face", "Ellie (flat 2D): face", 1, "/art/flat/mentors/ellie/avatar.webp"),
    slot("flat.bernie.full", "Bernie (flat 2D): full", 460 / 720, "/art/flat/mentors/bernie/full.webp"),
    slot("flat.bernie.hello", "Bernie (flat 2D): hello", 705 / 720, "/art/flat/mentors/bernie/hello.webp"),
    slot("flat.bernie.think", "Bernie (flat 2D): think", 682 / 720, "/art/flat/mentors/bernie/think.webp"),
    slot("flat.bernie.cheer", "Bernie (flat 2D): cheer", 677 / 720, "/art/flat/mentors/bernie/cheer.webp"),
    slot("flat.bernie.wrong", "Bernie (flat 2D): wrong", 708 / 720, "/art/flat/mentors/bernie/wrong.webp"),
    slot("flat.bernie.proud", "Bernie (flat 2D): proud", 644 / 720, "/art/flat/mentors/bernie/proud.webp"),
    slot("flat.bernie.face", "Bernie (flat 2D): face", 1, "/art/flat/mentors/bernie/avatar.webp"),
    slot("flat.ali.full", "Ali (flat 2D): full", 297 / 720, "/art/flat/mentors/ali/full.webp"),
    slot("flat.ali.hello", "Ali (flat 2D): hello", 702 / 720, "/art/flat/mentors/ali/hello.webp"),
    slot("flat.ali.think", "Ali (flat 2D): think", 704 / 720, "/art/flat/mentors/ali/think.webp"),
    slot("flat.ali.cheer", "Ali (flat 2D): cheer", 688 / 720, "/art/flat/mentors/ali/cheer.webp"),
    slot("flat.ali.wrong", "Ali (flat 2D): wrong", 693 / 720, "/art/flat/mentors/ali/wrong.webp"),
    slot("flat.ali.proud", "Ali (flat 2D): proud", 700 / 720, "/art/flat/mentors/ali/proud.webp"),
    slot("flat.ali.face", "Ali (flat 2D): face", 1, "/art/flat/mentors/ali/avatar.webp"),
    slot("flat.kim.full", "Kim (flat 2D): full", 480 / 720, "/art/flat/mentors/kim/full.webp"),
    slot("flat.kim.hello", "Kim (flat 2D): hello", 662 / 720, "/art/flat/mentors/kim/hello.webp"),
    slot("flat.kim.think", "Kim (flat 2D): think", 664 / 720, "/art/flat/mentors/kim/think.webp"),
    slot("flat.kim.cheer", "Kim (flat 2D): cheer", 651 / 720, "/art/flat/mentors/kim/cheer.webp"),
    slot("flat.kim.wrong", "Kim (flat 2D): wrong", 711 / 720, "/art/flat/mentors/kim/wrong.webp"),
    slot("flat.kim.proud", "Kim (flat 2D): proud", 665 / 720, "/art/flat/mentors/kim/proud.webp"),
    slot("flat.kim.face", "Kim (flat 2D): face", 1, "/art/flat/mentors/kim/avatar.webp"),
    slot("flat.paul.full", "Paul (flat 2D): full", 464 / 720, "/art/flat/mentors/paul/full.webp"),
    slot("flat.paul.hello", "Paul (flat 2D): hello", 680 / 720, "/art/flat/mentors/paul/hello.webp"),
    slot("flat.paul.think", "Paul (flat 2D): think", 714 / 720, "/art/flat/mentors/paul/think.webp"),
    slot("flat.paul.cheer", "Paul (flat 2D): cheer", 696 / 720, "/art/flat/mentors/paul/cheer.webp"),
    slot("flat.paul.wrong", "Paul (flat 2D): wrong", 718 / 720, "/art/flat/mentors/paul/wrong.webp"),
    slot("flat.paul.proud", "Paul (flat 2D): proud", 719 / 720, "/art/flat/mentors/paul/proud.webp"),
    slot("flat.paul.face", "Paul (flat 2D): face", 1, "/art/flat/mentors/paul/avatar.webp"),
    slot("flat.ravi.full", "Ravi (flat 2D): full", 562 / 720, "/art/flat/mentors/ravi/full.webp"),
    slot("flat.ravi.hello", "Ravi (flat 2D): hello", 707 / 720, "/art/flat/mentors/ravi/hello.webp"),
    slot("flat.ravi.think", "Ravi (flat 2D): think", 670 / 720, "/art/flat/mentors/ravi/think.webp"),
    slot("flat.ravi.cheer", "Ravi (flat 2D): cheer", 696 / 720, "/art/flat/mentors/ravi/cheer.webp"),
    slot("flat.ravi.wrong", "Ravi (flat 2D): wrong", 705 / 720, "/art/flat/mentors/ravi/wrong.webp"),
    slot("flat.ravi.proud", "Ravi (flat 2D): proud", 624 / 720, "/art/flat/mentors/ravi/proud.webp"),
    slot("flat.ravi.face", "Ravi (flat 2D): face", 1, "/art/flat/mentors/ravi/avatar.webp"),
    // World scenes in flat 2D (2026-12-10), one per mentor.
    slot("flat.world.crypto-basics", "World scene: Ellie's art loft (flat 2D)", 3 / 2, "/art/flat/worlds/crypto-basics.webp"),
    slot("flat.world.wallets-safety", "World scene: Bernie's lifeguard beach (flat 2D)", 3 / 2, "/art/flat/worlds/wallets-safety.webp"),
    slot("flat.world.market-fundamentals", "World scene: Ali's harbour market (flat 2D)", 3 / 2, "/art/flat/worlds/market-fundamentals.webp"),
    slot("flat.world.reading-charts", "World scene: Kim's rooftop studio (flat 2D)", 3 / 2, "/art/flat/worlds/reading-charts.webp"),
    slot("flat.world.risk-strategy", "World scene: Paul's chess garden (flat 2D)", 3 / 2, "/art/flat/worlds/risk-strategy.webp"),
    slot("flat.world.solana-onchain", "World scene: Ravi's neon street (flat 2D)", 3 / 2, "/art/flat/worlds/solana-onchain.webp"),
    slot("flat.nathalie.face", "Nathalie, face (flat 2D)", 1, "/art/flat/rivals/nathalie/avatar.webp"),
    slot("flat.dario.face", "Dario, face (flat 2D)", 1, "/art/flat/rivals/dario/avatar.webp"),
    // Rivals Nathalie and Dario + the end-game door, flat 2D (art/characters_2d, art/props_2d)
    slot("flat.dario.cheer", "Dario (flat 2D, locked 2026-12-10): cheer", 502 / 720, "/art/flat/rivals/dario/cheer.webp"),
    slot("flat.dario.flirt_bow", "Dario (flat 2D, locked 2026-12-10): flirt bow", 728 / 720, "/art/flat/rivals/dario/flirt_bow.webp"),
    slot("flat.dario.flirt_hand", "Dario (flat 2D, locked 2026-12-10): flirt hand", 548 / 720, "/art/flat/rivals/dario/flirt_hand.webp"),
    slot("flat.dario.flirt_impressed", "Dario (flat 2D, locked 2026-12-10): flirt impressed", 604 / 720, "/art/flat/rivals/dario/flirt_impressed.webp"),
    slot("flat.dario.flirt_smile", "Dario (flat 2D, locked 2026-12-10): flirt smile", 454 / 720, "/art/flat/rivals/dario/flirt_smile.webp"),
    slot("flat.dario.flirt_wink", "Dario (flat 2D, locked 2026-12-10): flirt wink", 529 / 720, "/art/flat/rivals/dario/flirt_wink.webp"),
    slot("flat.dario.hello", "Dario (flat 2D, locked 2026-12-10): hello", 612 / 720, "/art/flat/rivals/dario/hello.webp"),
    slot("flat.dario.proud", "Dario (flat 2D, locked 2026-12-10): proud", 704 / 720, "/art/flat/rivals/dario/proud.webp"),
    slot("flat.dario.think", "Dario (flat 2D, locked 2026-12-10): think", 553 / 720, "/art/flat/rivals/dario/think.webp"),
    slot("flat.dario.wrong", "Dario (flat 2D, locked 2026-12-10): wrong", 728 / 720, "/art/flat/rivals/dario/wrong.webp"),
    slot("flat.nathalie.cheer", "Nathalie (flat 2D, locked 2026-12-10): cheer", 669 / 720, "/art/flat/rivals/nathalie/cheer.webp"),
    slot("flat.nathalie.flirt_blush", "Nathalie (flat 2D, locked 2026-12-10): flirt blush", 573 / 720, "/art/flat/rivals/nathalie/flirt_blush.webp"),
    slot("flat.nathalie.flirt_impressed", "Nathalie (flat 2D, locked 2026-12-10): flirt impressed", 659 / 720, "/art/flat/rivals/nathalie/flirt_impressed.webp"),
    slot("flat.nathalie.flirt_kiss", "Nathalie (flat 2D, locked 2026-12-10): flirt kiss", 676 / 720, "/art/flat/rivals/nathalie/flirt_kiss.webp"),
    slot("flat.nathalie.flirt_promise", "Nathalie (flat 2D, locked 2026-12-10): flirt promise", 583 / 720, "/art/flat/rivals/nathalie/flirt_promise.webp"),
    slot("flat.nathalie.flirt_wink", "Nathalie (flat 2D, locked 2026-12-10): flirt wink", 656 / 720, "/art/flat/rivals/nathalie/flirt_wink.webp"),
    slot("flat.nathalie.hello", "Nathalie (flat 2D, locked 2026-12-10): hello", 695 / 720, "/art/flat/rivals/nathalie/hello.webp"),
    slot("flat.nathalie.proud", "Nathalie (flat 2D, locked 2026-12-10): proud", 708 / 720, "/art/flat/rivals/nathalie/proud.webp"),
    slot("flat.nathalie.think", "Nathalie (flat 2D, locked 2026-12-10): think", 604 / 720, "/art/flat/rivals/nathalie/think.webp"),
    slot("flat.nathalie.wrong", "Nathalie (flat 2D, locked 2026-12-10): wrong", 653 / 720, "/art/flat/rivals/nathalie/wrong.webp"),
    slot("flat.door.closed", "End-game door, closed (flat 2D, locked 2026-12-10)", 852 / 900, "/art/flat/props/door_closed.webp"),
    slot("flat.door.open", "End-game door, open (flat 2D, locked 2026-12-10)", 837 / 900, "/art/flat/props/door_open.webp"),

    // Island and territory
    slot("island.map", "Soltopia island map (menu)", 16 / 10),
    // World backgrounds, Nathalie's cartoon style, no characters, no text (brief: docs/CHATGPT_BACKGROUNDS_BRIEF.md)
    slot("cb.diorama", "Crypto Basics: Ellie's open-air art market and studio", 16 / 10),
    slot("ws.diorama", "Wallets and Safety: Bernie's beach and lifeguard tower", 16 / 10),
    slot("mf.diorama", "Market Fundamentals: Ali's crypto-native harbour fish market (v2, 2026-12-10)", 3 / 2, "/art/v2/worlds/world3_mf_scene.webp"),
    slot("rc.diorama", "Reading Charts: Kim's architecture studio over the city", 16 / 10),
    slot("rs.diorama", "Risk and Strategy: Paul's chess garden on the cliffs", 16 / 10),
    slot("so.diorama", "Solana and On-chain: Ravi's neon tech district at dusk", 16 / 10),
    // Mission markers follow "<world-id>.node.<n>" and "<world-id>.mastery.node";
    // unknown ids still render a labelled placeholder, so new worlds need no code.
    ...Array.from({ length: 10 }, (_, i) => slot(`market-fundamentals.node.${i + 1}`, `Market Fundamentals mission ${i + 1} marker`, 1)),
    slot("market-fundamentals.mastery.node", "Market Fundamentals mastery marker", 1),
    ...Array.from({ length: 6 }, (_, i) => slot(`world.${i + 1}.icon`, `World ${i + 1} icon on the map`, 1)),
    slot("atlas.fragment", "Lost Atlas fragment icon", 1),
    slot("atlas.fragment.locked", "Lost Atlas fragment, not found yet", 1),

    // Lesson card illustrations
    ...[1, 2, 3].flatMap((m) => [1, 2, 3, 4].map((c) => slot(`mf.m${m}.card${c}`, `Mission ${m}, learn card ${c} illustration`, 16 / 9))),
    slot("mf.mastery.card1", "Market Fundamentals mastery intro", 16 / 9),

    // UI icons
    slot("icon.xp", "XP icon", 1),
    slot("icon.streak", "Streak icon", 1),
    slot("icon.star", "Star", 1),
  ].map((s) => [s.id, s]),
);

/** Unknown ids (e.g. a new world's markers) get a labelled 16:9 or square placeholder. */
export const asset = (id: string): AssetSlot => ASSETS[id] ?? { id, what: id, ratio: id.includes("card") || id.includes("diorama") ? 16 / 9 : 1 };
