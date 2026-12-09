// World mentors: one character teaches each world (project owner's cast, 2026-12-09).
// WORKING COPY: ChatGPT owns their final lines; the project owner approves.
// A world without an entry simply shows no mentor.
export type Mentor = {
  name: string;
  role: string;
  art: string;
  /** Head-and-shoulders crop, for compact spots like lesson cards. */
  face: string;
  /** Bubble colours, so each mentor reads as their own voice next to Arnold. */
  tone: "lifeguard" | "boutique" | "blueprint" | "chess";
  lines: {
    /** On the world screen. */
    world: string;
    /** On the first lesson card of each mission in the world. */
    lesson: string;
  };
};

export const MENTORS: Record<string, Mentor> = {
  "wallets-safety": {
    name: "Bernie",
    role: "Lifeguard, Wallets and Safety mentor",
    art: "bernie.idle",
    face: "bernie.face",
    tone: "lifeguard",
    lines: {
      world: "I'm Bernie, your lifeguard. Out here the sharks want your seed phrase. Stick with me and you'll spot them first.",
      lesson: "Whistle's ready. If anything here looks fishy, it probably is.",
    },
  },
  "market-fundamentals": {
    name: "Ellie",
    role: "Boutique owner, Market Fundamentals mentor",
    art: "ellie.idle",
    face: "ellie.face",
    tone: "boutique",
    lines: {
      world: "I'm Ellie. I run a boutique, so I know why a dress sells out at $60 and sits on the rail at $90. Markets work the same way. Let's read them.",
      lesson: "Buyers, sellers, price. Same story in my shop as on the chart.",
    },
  },
  "reading-charts": {
    name: "Kim",
    role: "Architect, Reading Charts mentor",
    art: "kim.idle",
    face: "kim.face",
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
    tone: "chess",
    lines: {
      world: "I'm Paul. In chess, the player who protects his pieces outlasts the one who chases every capture. Markets reward the same patience. Let's plan before we move.",
      lesson: "Think three moves ahead, and know what you can afford to lose.",
    },
  },
};

export const mentorFor = (worldId: string): Mentor | undefined => MENTORS[worldId];
