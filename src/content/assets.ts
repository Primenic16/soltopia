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
    slot("brand.logo", "Soltopia logo", 3),
    slot("sollie.idle", "Sollie, official master (2026-12-09)", 492 / 720, "/art/v2/sollie.webp"),
    slot("arnold.idle", "Arnold the Gekko, official master (2026-12-09)", 591 / 720, "/art/v2/arnold.webp"),
    slot("ellie.idle", "Ellie, artist entrepreneur, Crypto Basics mentor (Nathalie style, 2026-12-09)", 280 / 720, "/art/v2/ellie/full.webp"),
    slot("paul.idle", "Paul, redesign pending (Nathalie's style) (animal art archived 2026-12-09)", 3 / 4),
    slot("paul.face", "Paul, redesign pending (Nathalie's style) (animal art archived 2026-12-09) face", 1),
    slot("kim.idle", "Kim, redesign pending (Nathalie's style) (animal art archived 2026-12-09)", 3 / 4),
    slot("kim.face", "Kim, redesign pending (Nathalie's style) (animal art archived 2026-12-09) face", 1),
    slot("ellie.face", "Ellie, face", 1, "/art/v2/ellie/face.webp"),
    slot("ellie.happy", "Ellie cheering", 384 / 205, "/art/v2/ellie/happy.webp"),
    slot("ellie.thinking", "Ellie thinking, tablet and pen", 384 / 191, "/art/v2/ellie/thinking.webp"),
    slot("ellie.surprised", "Ellie surprised", 384 / 209, "/art/v2/ellie/surprised.webp"),
    slot("ellie.down", "Ellie fed up", 384 / 189, "/art/v2/ellie/down.webp"),
    slot("ellie.relaxed", "Ellie relaxed and proud", 384 / 219, "/art/v2/ellie/relaxed.webp"),
    slot("ali.idle", "Ali, fisherman, Market Fundamentals mentor (Nathalie style, 2026-12-09)", 284 / 720, "/art/v2/ali/full.webp"),
    slot("ali.face", "Ali, face", 1, "/art/v2/ali/face.webp"),
    slot("ali.happy", "Ali cheering", 384 / 280, "/art/v2/ali/happy.webp"),
    slot("ali.thinking", "Ali thinking", 384 / 236, "/art/v2/ali/thinking.webp"),
    slot("ali.idea", "Ali with an idea", 384 / 235, "/art/v2/ali/idea.webp"),
    slot("ali.worried", "Ali worried", 384 / 229, "/art/v2/ali/worried.webp"),
    slot("ali.welcome", "Ali welcoming you", 384 / 281, "/art/v2/ali/welcome.webp"),
    // 2026-12-09: art direction: human cast in Nathalie's style; the animal mentors are archived in public/art/archive/v2/animal_cast_2026-12-09.
    slot("flint.idle", "Flint, redesign pending (Nathalie's style)", 3 / 4),
    slot("flint.face", "Flint, redesign pending (Nathalie's style) face", 1),
    slot("bernie.face", "Bernie, redesign pending (Nathalie's style) (animal art archived 2026-12-09) face", 1),
    slot("bernie.idle", "Bernie, redesign pending (Nathalie's style) (animal art archived 2026-12-09)", 3 / 4),
    slot("sollie.correct", "Sollie reacting: right answer", 1, "/art/reactions/sollie_correct.webp"),
    slot("sollie.wrong", "Sollie reacting: wrong answer", 1, "/art/reactions/sollie_wrong.webp"),
    slot("sollie.levelup", "Sollie celebrating a cleared mission", 1, "/art/reactions/sollie_levelup.webp"),
    slot("sollie.hint", "Sollie giving a tip", 1, "/art/reactions/sollie_hint.webp"),
    slot("rival.portrait", "Nathalie, your rival (Daily Rival), portrait (locked 2026-12-09)", 1, "/art/v2/nathalie/face.webp"),
    slot("rival.full", "Nathalie, full body, pointing at you", 274 / 720, "/art/v2/nathalie/full.webp"),
    slot("rival.laugh", "Nathalie laughing: she beat you", 384 / 245, "/art/v2/nathalie/laugh.webp"),
    slot("rival.sulk", "Nathalie sulking: you beat her", 384 / 234, "/art/v2/nathalie/sulk.webp"),
    slot("rival.mock", "Nathalie mocking, tongue out", 384 / 228, "/art/v2/nathalie/mock.webp"),
    slot("rival.confused", "Nathalie puzzled: a draw", 384 / 222, "/art/v2/nathalie/confused.webp"),
    slot("rival.smug", "Nathalie smug, arms crossed", 384 / 294, "/art/v2/nathalie/smug.webp"),

    // Island and territory
    slot("island.map", "Soltopia island map (menu)", 16 / 10),
    // World backgrounds, Nathalie's cartoon style, no characters, no text (brief: docs/CHATGPT_BACKGROUNDS_BRIEF.md)
    slot("cb.diorama", "Crypto Basics: Ellie's boutique street, island market district", 16 / 10),
    slot("ws.diorama", "Wallets and Safety: Bernie's beach and lifeguard tower", 16 / 10),
    slot("mf.diorama", "Market Fundamentals: Ali's harbour fish market at morning", 16 / 10),
    slot("rc.diorama", "Reading Charts: Kim's architecture studio over the city", 16 / 10),
    slot("rs.diorama", "Risk and Strategy: Paul's chess garden on the cliffs", 16 / 10),
    slot("so.diorama", "Solana and On-chain: Flint's neon tech district at dusk", 16 / 10),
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
