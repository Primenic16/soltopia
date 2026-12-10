// World stages (owner idea, 2026-12-10): the world's scene fills the screen, the mentor
// stands in it and talks to you. Each world tunes how the mentor's art sits in its scene:
// a bolder ink outline where the scene's lines are heavy, and a light tint for its light.
// Talk lines are a WORKING COPY until ChatGPT writes each mentor's voice; no trading advice.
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
};

export const STAGES: Record<string, Stage> = {
  "market-fundamentals": {
    scene: "mf.diorama",
    focus: "52% 60%",
    // He stands at the front edge of the boardwalk, nearest the camera: next to the
    // foreground crates and the fish counter he reads about 86% of the frame tall.
    height: 0.95,
    heightPhone: 0.86,
    floor: 0.015,
    // Desktop: on the open boards just right of the corner plant and rope coil.
    x: 0.17,
    // Phone: the crop hides that corner, so he stands at the left edge.
    xPhone: 0.02,
    // Open harbour and sky on the left: light from the front-left.
    light: "left",
    outline: 3,
    tint: "rgba(255, 196, 140, 0.16)",
    // Ali's colours: sea blue fading to warm straw.
    wash: "linear-gradient(180deg, #d6ecff 0%, #e9f4ff 40%, #fff4e0 100%)",
    talk: [
      { mood: "hello", line: "Welcome to my harbour! I sell my catch here every morning, and every stall takes crypto." },
      { mood: "think", line: "Watch the crowd. More buyers than fish? The price goes up. More fish than buyers? It drops." },
      { mood: "cheer", line: "Charts are just that story, drawn every day. Same market, more stalls." },
      { mood: "proud", line: "Your missions are down this boardwalk. Let's read the market together." },
    ],
  },
};
