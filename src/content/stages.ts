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
  /** Extra ink outline around the mentor, in px at stage size. */
  outline: number;
  /** Colour washed lightly over the mentor to match the scene's light. */
  tint: string;
  /** What the mentor says, one bubble per tap, with the face shown for each line. */
  talk: { line: string; mood: Mood }[];
};

export const STAGES: Record<string, Stage> = {
  "market-fundamentals": {
    scene: "mf.diorama",
    focus: "58% 60%",
    outline: 3,
    tint: "rgba(255, 196, 140, 0.16)",
    talk: [
      { mood: "hello", line: "Welcome to my harbour! I sell my catch here every morning, and every stall takes crypto." },
      { mood: "think", line: "Watch the crowd. More buyers than fish? The price goes up. More fish than buyers? It drops." },
      { mood: "cheer", line: "Charts are just that story, drawn every day. Same market, more stalls." },
      { mood: "proud", line: "Your missions are down this boardwalk. Let's read the market together." },
    ],
  },
};
