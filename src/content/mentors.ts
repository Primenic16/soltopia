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
  /** Moods whose art faces the viewer's right. Beside Sollie (who stands on the left) these are
   *  mirrored so the mentor faces him (owner, 2026-12-11). */
  facesRight?: Mood[];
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
    art: "flat.ellie.full",
    face: "flat.ellie.face",
    facesRight: ["proud"],
    moods: { hello: "flat.ellie.hello", think: "flat.ellie.think", cheer: "flat.ellie.cheer", wrong: "flat.ellie.wrong", proud: "flat.ellie.proud" },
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
    art: "flat.bernie.full",
    face: "flat.bernie.face",
    facesRight: ["proud"],
    moods: { hello: "flat.bernie.hello", think: "flat.bernie.think", cheer: "flat.bernie.cheer", wrong: "flat.bernie.wrong", proud: "flat.bernie.proud" },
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
    art: "flat.ali.full",
    face: "flat.ali.face",
    facesRight: ["proud"],
    moods: { hello: "flat.ali.hello", think: "flat.ali.think", cheer: "flat.ali.cheer", wrong: "flat.ali.wrong", proud: "flat.ali.proud" },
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
    art: "flat.kim.full",
    face: "flat.kim.face",
    facesRight: ["proud"],
    moods: { hello: "flat.kim.hello", think: "flat.kim.think", cheer: "flat.kim.cheer", wrong: "flat.kim.wrong", proud: "flat.kim.proud" },
    tone: "blueprint",
    lines: {
      world: "I'm Kim, the island's architect. A chart is a blueprint of what buyers and sellers already did. Learn to read the lines and you'll see the structure.",
      lesson: "Every candle is a brick. Let's see what they build.",
    },
  },
  "risk-strategy": {
    name: "Paul",
    role: "Chess master, Risk and Strategy mentor",
    art: "flat.paul.full",
    face: "flat.paul.face",
    moods: { hello: "flat.paul.hello", think: "flat.paul.think", cheer: "flat.paul.cheer", wrong: "flat.paul.wrong", proud: "flat.paul.proud" },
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
    art: "flat.ravi.full",
    face: "flat.ravi.face",
    facesRight: ["proud"],
    moods: { hello: "flat.ravi.hello", think: "flat.ravi.think", cheer: "flat.ravi.cheer", wrong: "flat.ravi.wrong", proud: "flat.ravi.proud" },
    tone: "neon",
    lines: {
      // Placeholder lines until ChatGPT writes Ravi's voice.
      world: "I'm Ravi. Everything on Solana leaves a public trail. Staking, swaps, tokens, all of it. Let's learn to read it.",
      lesson: "On-chain, nothing is hidden. You just have to know where to look.",
    },
  },
};

export const mentorFor = (worldId: string): Mentor | undefined => MENTORS[worldId];
