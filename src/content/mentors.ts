// World mentors: one character teaches each world (project owner's cast, 2026-12-09).
// WORKING COPY: ChatGPT owns their final lines; the project owner approves.
// A world without an entry simply shows no mentor.
/** The moments a character reacts to: greeting you, watching you think, a right answer, a wrong answer, a cleared mission. */
export type Mood = "hello" | "think" | "cheer" | "wrong" | "proud";

export type Mentor = {
  name: string;
  role: string;
  art: string;
  /** Head-and-shoulders crop, for compact spots like lesson cards. */
  face: string;
  /** Bubble colours, so each mentor reads as their own voice next to Arnold. */
  tone: "lifeguard" | "boutique" | "fisher" | "blueprint" | "chess" | "neon";
  /** Expression art for each moment (see Mood). Missing art falls back to the face. */
  moods: Record<Mood, string>;
  lines: {
    /** On the world screen. */
    world: string;
    /** On the first lesson card of each mission in the world. */
    lesson: string;
  };
};

export const MENTORS: Record<string, Mentor> = {
  "crypto-basics": {
    // Ellie moved here from Market Fundamentals (project owner, 2026-12-09).
    name: "Ellie",
    role: "Artist entrepreneur, Crypto Basics mentor",
    art: "ellie.idle",
    face: "ellie.face",
    moods: { hello: "ellie.relaxed", think: "ellie.thinking", cheer: "ellie.happy", wrong: "ellie.surprised", proud: "ellie.happy" },
    tone: "boutique",
    lines: {
      // Placeholder lines until ChatGPT writes Ellie's new voice.
      world: "I'm Ellie. I make art and sell it myself, so I care how money works. Let's find out what crypto actually is, one coin at a time.",
      lesson: "Money is just an agreement. Let's see how crypto makes one.",
    },
  },
  "wallets-safety": {
    name: "Bernie",
    role: "Lifeguard, Wallets and Safety mentor",
    art: "bernie.idle",
    face: "bernie.face",
    moods: { hello: "bernie.proud", think: "bernie.thinking", cheer: "bernie.happy", wrong: "bernie.worried", proud: "bernie.proud" },
    tone: "lifeguard",
    lines: {
      world: "I'm Bernie, your lifeguard. Out here the sharks want your seed phrase. Stick with me and you'll spot them first.",
      lesson: "Whistle's ready. If anything here looks fishy, it probably is.",
    },
  },
  "market-fundamentals": {
    // Ali replaced Ellie here (project owner, 2026-12-09). Ellie's art is still in assets.ts.
    name: "Ali",
    role: "Fisherman, Market Fundamentals mentor",
    art: "ali.idle",
    face: "ali.face",
    moods: { hello: "ali.welcome", think: "ali.thinking", cheer: "ali.happy", wrong: "ali.worried", proud: "ali.idea" },
    tone: "fisher",
    lines: {
      // Placeholder lines until ChatGPT writes Ali's voice.
      world: "I'm Ali. I sell my catch at the harbour every morning. Lots of fish and few buyers? Prices drop. Markets work the same way. Let's read them.",
      lesson: "Buyers, sellers, price. Same story at my fish stall as on the chart.",
    },
  },
  "reading-charts": {
    name: "Kim",
    role: "Architect, Reading Charts mentor",
    art: "kim.idle",
    face: "kim.face",
    moods: { hello: "kim.wink", think: "kim.thinking", cheer: "kim.happy", wrong: "kim.worried", proud: "kim.proud" },
    tone: "blueprint",
    lines: {
      world: "I'm Kim, the island's architect. A chart is a blueprint of what buyers and sellers already did. Learn to read the lines and you'll see the structure.",
      lesson: "Every candle is a brick. Let's see what they build.",
    },
  },
  "risk-strategy": {
    name: "Paul",
    role: "Chess master, Risk and Strategy mentor",
    art: "paul.idle",
    face: "paul.face",
    moods: { hello: "paul.welcome", think: "paul.thinking", cheer: "paul.happy", wrong: "paul.worried", proud: "paul.proud" },
    tone: "chess",
    lines: {
      world: "I'm Paul. In chess, the player who protects his pieces outlasts the one who chases every capture. Markets reward the same patience. Let's plan before we move.",
      lesson: "Think three moves ahead, and know what you can afford to lose.",
    },
  },
  "solana-onchain": {
    // Ravi, World 6 mentor; replaced Flint the cat (project owner, 2026-12-09).
    name: "Ravi",
    role: "On-chain explorer, Solana and On-chain mentor",
    art: "ravi.idle",
    face: "ravi.face",
    moods: { hello: "ravi.happy", think: "ravi.thinking", cheer: "ravi.idea", wrong: "ravi.shocked", proud: "ravi.happy" },
    tone: "neon",
    lines: {
      // Placeholder lines until ChatGPT writes Ravi's voice.
      world: "I'm Ravi. Everything on Solana leaves a public trail. Staking, swaps, tokens, all of it. Let's learn to read it.",
      lesson: "On-chain, nothing is hidden. You just have to know where to look.",
    },
  },
};

export const mentorFor = (worldId: string): Mentor | undefined => MENTORS[worldId];
