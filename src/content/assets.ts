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
    slot("ellie.idle", "Ellie the deer, Crypto Basics mentor (2026-12-09, all-animal cast; old human Ellie in public/art/archive/v2)", 564 / 720, "/art/v2/ellie.webp"),
    slot("paul.idle", "Paul the owl chess master, Risk and Strategy mentor (2026-12-09; human Paul archived in public/art/archive/v2)", 611 / 720, "/art/v2/paul.webp"),
    slot("paul.face", "Paul, face only", 1, "/art/v2/paul_face.webp"),
    slot("kim.idle", "Kim the red panda architect, Reading Charts mentor (2026-12-09; human Kim archived in public/art/archive/v2)", 603 / 720, "/art/v2/kim.webp"),
    slot("kim.face", "Kim, face only", 1, "/art/v2/kim_face.webp"),
    slot("ellie.face", "Ellie, face only", 1, "/art/v2/ellie_face.webp"),
    slot("ali.idle", "Ali the otter, fisherman, Market Fundamentals mentor (official master locked 2026-12-09)", 523 / 720, "/art/v2/ali.webp"),
    slot("ali.face", "Ali, face only", 1, "/art/v2/ali_face.webp"),
    // Flint: approved 2026-12-09; art file not saved yet. Add file paths when it lands.
    slot("flint.idle", "Flint the cat, Solana and On-chain mentor", 3 / 4),
    slot("flint.face", "Flint, face only", 1),
    slot("bernie.face", "Bernie, face only", 1, "/art/v2/bernie_face.webp"),
    slot("bernie.idle", "Bernie the turtle lifeguard V2, Wallets and Safety mentor (2026-12-09; V1 archived in public/art/archive/v2)", 598 / 720, "/art/v2/bernie.webp"),
    slot("sollie.correct", "Sollie reacting: right answer", 1, "/art/reactions/sollie_correct.webp"),
    slot("sollie.wrong", "Sollie reacting: wrong answer", 1, "/art/reactions/sollie_wrong.webp"),
    slot("sollie.levelup", "Sollie celebrating a cleared mission", 1, "/art/reactions/sollie_levelup.webp"),
    slot("sollie.hint", "Sollie giving a tip", 1, "/art/reactions/sollie_hint.webp"),
    slot("rival.portrait", "Daily Rival character portrait", 1),

    // Island and territory
    slot("island.map", "Island map (menu)", 16 / 10),
    slot("mf.diorama", "Market Fundamentals diorama (tropical daylight)", 16 / 10),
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
