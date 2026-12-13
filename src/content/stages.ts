// World stages (owner idea, 2026-12-10): the world's scene fills the screen, the mentor
// stands in it and talks to you. Each world tunes how the mentor's art sits in its scene:
// a bolder ink outline where the scene's lines are heavy, and a light tint for its light.
// Talk lines are a WORKING COPY until ChatGPT writes each mentor's voice and the owner approves; no trading advice.
import type { Mood } from "./mentors";

export type Stage = {
  /** Asset slot of the world scene (3:2). */
  scene: string;
  /** CSS background-position, so phones keep the right part of the scene. */
  focus: string;
  /** Mentor height as a share of the scene's height, from the scene's own perspective
   *  (where they stand, how big the props around them are). The stage always shows the
   *  scene's full height, so this holds on every screen. */
  height: number;
  /** Same on phones (the dialogue box covers his knees there). */
  heightPhone: number;
  /** Where the feet touch the floor, as a share of the scene's height from the bottom. */
  floor: number;
  /** Left edge of the mentor on desktop (full 3:2 scene), as a share of the width.
   *  Pick a spot where the floor is open: never on a plant, crate or prop. */
  x: number;
  /** Same on phones, where the scene is cropped around `focus`. */
  xPhone: number;
  /** Where the scene's key light comes from; sets the cast shadow and the shading side. */
  light: "left" | "right";
  /** Extra ink outline around the mentor, in px at stage size. */
  outline: number;
  /** Flat colour wash behind the world's mission path (the world's own colours, light).
   *  The scene shows through it faintly; paths have no painted background (owner, 2026-12-10). */
  wash: string;
  /** Colour washed lightly over the mentor to match the scene's light. */
  tint: string;
  /** What the mentor says, one bubble per tap, with the face shown for each line. */
  talk: { line: string; mood: Mood }[];
  /** Where the player stands in this scene (their own look, drawn from layers by the code).
   *  Missing = PLAYER_SPOT. Pick open floor, like the mentor's spot. */
  player?: Partial<PlayerSpot>;
};

/** The player's spot in a scene (owner 2026-12-12: "include the characters' image in every scene").
 *  The player stands a step behind the mentor, so they are drawn a little smaller and higher up. */
/** The player standing in world scenes (d0452cd). Off (owner 2026-12-13: "dont put the character in the
 *  background there"): the spot code stays, ready for another way to show the player in scenes. */
export const PLAYER_IN_SCENES = false;

export type PlayerSpot = {
  /** Right edge of the player, as a share of the width (desktop, full 3:2 scene). */
  right: number;
  /** Same on phones, where the scene is cropped around `focus`. */
  rightPhone: number;
  /** The player's height as a share of the mentor's (under 1 = a step further back). */
  scale: number;
  /** How much higher the feet stand than the mentor's, as a share of the scene's height. */
  lift: number;
  /** Phones only: moves the mentor this far (share of the width) to make room for the player. */
  mentorShiftPhone: number;
  /** Mirror the player, so they look the other way (owner 2026-12-12: "sometimes ... flip horizontally"). */
  flip: boolean;
};
export const PLAYER_SPOT: PlayerSpot = { right: 0.04, rightPhone: 0.02, scale: 0.76, lift: 0.01, mentorShiftPhone: 0, flip: false };
export const playerSpot = (s: Stage): PlayerSpot => ({ ...PLAYER_SPOT, ...s.player });

export const STAGES: Record<string, Stage> = {
  // Flat 2D scenes (2026-12-10, docs/STYLE_BIBLE.md): no ink outline on the mentors (outline 0),
  // the scene's light is a soft wash only. Spots are measured on each 1536x1024 scene.
  "crypto-basics": {
    scene: "flat.world.crypto-basics",
    focus: "38% 60%",
    // Open floorboards left of the mint press, between the sales table and the sofa.
    height: 0.86,
    heightPhone: 0.8,
    floor: 0.06,
    x: 0.24,
    xPhone: 0.04,
    // Sunset through the arched windows, behind and to the right of her.
    light: "right",
    outline: 0,
    tint: "rgba(255, 190, 120, 0.12)",
    wash: "linear-gradient(180deg, #f1e6ff 0%, #f7f0ff 45%, #fff7df 100%)",
    talk: [
      { mood: "hello", line: "Hello. Sorry about the mess. They came at night." },
      { mood: "think", line: "They took my paintings and left a coin on my table. It wasn't real." },
      { mood: "cheer", line: "Learn what real money is, and you'll spot their fakes anywhere." },
      { mood: "proud", line: "Your missions start here. Help me find out who sent them." },
    ],
  },
  "wallets-safety": {
    player: { mentorShiftPhone: -0.16, rightPhone: -0.02, flip: true },
    scene: "flat.world.wallets-safety",
    focus: "40% 55%",
    // Open sand left of the tower stairs, clear of the rocks in the corner.
    height: 0.9,
    heightPhone: 0.84,
    floor: 0.06,
    x: 0.12,
    xPhone: 0.02,
    // Midday sun from the open sea on the left.
    light: "left",
    outline: 0,
    tint: "rgba(255, 230, 170, 0.1)",
    wash: "linear-gradient(180deg, #dff6ff 0%, #effbff 45%, #fff3dc 100%)",
    talk: [
      { mood: "hello", line: "Bernie. Lifeguard. I watch the water. That night, I wasn't watching my tower." },
      { mood: "think", line: "They didn't break the lock. Someone gave them the key." },
      { mood: "wrong", line: "Anyone asking for your seed phrase is a shark. No exceptions. Not even me." },
      { mood: "proud", line: "Stay between the flags and follow the missions. Let's find the Ghost." },
    ],
  },
  "market-fundamentals": {
    scene: "flat.world.market-fundamentals",
    focus: "45% 60%",
    // Open boardwalk planks in front of the pay pads, left of the fish stall.
    height: 0.9,
    heightPhone: 0.84,
    floor: 0.05,
    x: 0.26,
    xPhone: 0.04,
    // Morning light from the open harbour on the left.
    light: "left",
    outline: 0,
    tint: "rgba(255, 200, 170, 0.1)",
    wash: "linear-gradient(180deg, #d6ecff 0%, #e9f4ff 40%, #fff4e0 100%)",
    talk: [
      { mood: "hello", line: "Welcome to my harbour. The stalls are open again, but nobody trusts the prices." },
      { mood: "think", line: "The raiders sold a coin that only went up. Then nobody could sell it." },
      { mood: "cheer", line: "Buyers, sellers, price. Learn that, and their tricks stop working." },
      { mood: "proud", line: "Your missions are down this boardwalk. Let's read the market together." },
    ],
  },
  "reading-charts": {
    player: { mentorShiftPhone: -0.2, rightPhone: -0.03, flip: true },
    scene: "flat.world.reading-charts",
    focus: "42% 55%",
    // Open deck between the coffee bar and the drafting table.
    height: 0.86,
    heightPhone: 0.8,
    floor: 0.07,
    x: 0.1,
    xPhone: 0.02,
    // Clear late-morning sky behind the skyline, sun from the left.
    light: "left",
    outline: 0,
    tint: "rgba(200, 220, 255, 0.1)",
    wash: "linear-gradient(180deg, #e2ecff 0%, #f1f5ff 45%, #fff8e6 100%)",
    talk: [
      { mood: "hello", line: "Oh! Hi! Mind the blueprints. And the crane. They knocked it over." },
      { mood: "think", line: "A chart is a blueprint of what people already did. The raiders hope you never read one." },
      { mood: "cheer", line: "Every candle is a brick. Read enough of them and you'll see the cracks." },
      { mood: "proud", line: "Your missions are on the plans. Carefully, now. More carefully than I walk." },
    ],
  },
  "risk-strategy": {
    player: { mentorShiftPhone: -0.14, rightPhone: -0.01 },
    scene: "flat.world.risk-strategy",
    focus: "45% 60%",
    // Open chessboard floor, left of the hologram table.
    height: 0.9,
    heightPhone: 0.84,
    floor: 0.05,
    x: 0.2,
    xPhone: 0.02,
    // Low warm sun over the sea on the left.
    light: "left",
    outline: 0,
    tint: "rgba(255, 196, 140, 0.12)",
    wash: "linear-gradient(180deg, #efe8ff 0%, #f7f3ff 45%, #fff1dc 100%)",
    talk: [
      { mood: "hello", line: "Ah. A new player. They took my king. Sit, if you can keep up." },
      { mood: "think", line: "Raiders chase every capture. Masters protect their pieces first." },
      { mood: "wrong", line: "Never risk what you cannot afford to lose. On the board or off it." },
      { mood: "proud", line: "Your missions are laid out like a game. Think three moves ahead. They did." },
    ],
  },
  "solana-onchain": {
    // Ravi sits, so the player is sized against a standing person, not his seated height.
    player: { scale: 1, flip: true },
    scene: "flat.world.solana-onchain",
    focus: "48% 60%",
    // He crouches on the open street, in front of the block chain overhead.
    height: 0.66,
    heightPhone: 0.62,
    floor: 0.06,
    x: 0.36,
    xPhone: 0.04,
    // Neon from the big screens on the right.
    light: "right",
    outline: 0,
    tint: "rgba(120, 90, 255, 0.12)",
    wash: "linear-gradient(180deg, #e9e2ff 0%, #f1ecff 45%, #e3fff3 100%)",
    talk: [
      { mood: "hello", line: "You found my street. Took you long enough. Mind the broken screens." },
      { mood: "think", line: "Every block up there links to the one before. Break one, and everyone sees it." },
      { mood: "cheer", line: "The raiders moved money that night. Money on a chain leaves a trail." },
      { mood: "proud", line: "Your missions are down the street. Stay sharp. Someone up the mountain is watching." },
    ],
  },
};
