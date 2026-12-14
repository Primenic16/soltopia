// Art for the two map levels: one ChatGPT scene per land + one island overview.
// Images live in public/art/lands/ (made from art/map/ by tools/prepare_scenes.py).
import type { LandId } from "./curriculum";
import type { CastId } from "./cast";

/** Lands that already have a drawn scene. The rest show a code-drawn stand-in. */
export const SCENES = new Set<LandId>(["bazaar", "lifeguard", "lighthouse", "dunes", "crater"]);
export const sceneImg = (id: LandId) => `/art/lands/${id}.webp`;
export const ISLAND_IMG = "/art/lands/island.webp";

/** Look of each land's path area (the plain bottom of its scene continues here). */
export const LAND_LOOK: Record<LandId, { ground: string; deco: string[]; sky: string }> = {
  bazaar: { ground: "#A3E062", deco: ["#FF8FB0", "#FFC94D", "#C9A6FF"], sky: "#7FD3F5" },
  lifeguard: { ground: "#FDDB93", deco: ["#FF6B8B", "#00C2FF", "#FFFFFF"], sky: "#5CCBF2" },
  lighthouse: { ground: "#91D25F", deco: ["#FFFFFF", "#C9A6FF", "#FFC94D"], sky: "#8FB8F0" },
  dunes: { ground: "#FDD195", deco: ["#C9A6FF", "#FF8FB0", "#14F195"], sky: "#FFC7D9" },
  crater: { ground: "#93DA5F", deco: ["#14F195", "#9945FF", "#FFFFFF"], sky: "#B9A6F0" },
};

/**
 * Where each land sits on the island picture, as a fraction of its width/height.
 * The picture is the true Mauritius coast with landmark stickers on their real spots
 * (tools/island_map/geo/placed.json). `at` = the landmark, the pin floats just above it.
 */
export const ISLAND_PINS: Record<LandId, { x: number; y: number }> = {
  bazaar: { x: 0.389, y: 0.394 }, // Port Louis Central Market
  lifeguard: { x: 0.2, y: 0.53 }, // Flic en Flac beach
  lighthouse: { x: 0.239, y: 0.439 }, // Albion lighthouse
  dunes: { x: 0.232, y: 0.699 }, // Chamarel Seven Coloured Earth
  crater: { x: 0.4225, y: 0.574 }, // Trou aux Cerfs
};
/** How far above its landmark a pin floats (fraction of picture height). */
export const PIN_LIFT = 0.045;
/** The beach where Sollie starts (Grand Baie). */
export const ISLAND_START = { x: 0.541, y: 0.212 };

/** Side characters of a land. Each stands alone on the path, beside a stop (one per unit, from unit 2), facing the path. Tap to talk. */
export type SpotId = "harbour" | "seaplane" | "surf" | "jetty";
export const LAND_SPOTS: Record<LandId, { id: SpotId; who: CastId; label: string }[]> = {
  bazaar: [
    { id: "harbour", who: "bandit", label: "Harbour" },
    { id: "seaplane", who: "ravi", label: "Seaplane" },
  ],
  lifeguard: [
    { id: "surf", who: "teo", label: "Surf spot" },
    { id: "jetty", who: "bruno", label: "Jetty" },
  ],
  lighthouse: [],
  dunes: [],
  crater: [],
};

/** Painted props that stand beside the path (cut from one ChatGPT sheet per land, tied to its mentor (lifeguard = Bernie, minimal flat, no outlines)).
 * Lands without a list keep the drawn-in-code bushes and rocks. */
export const LAND_PROPS: Partial<Record<LandId, string[]>> = {
  lifeguard: ["can", "palm", "chest", "flag", "bush", "tower", "shades", "pouch"],
};
export const propImg = (land: LandId, name: string) => `/art/props/${land}_${name}.webp`;
