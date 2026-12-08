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

/** Side characters that live in a land (tap them in the scene). x, y = where their feet stand, as a fraction of the scene. */
export type SpotId = "harbour" | "seaplane" | "surf" | "jetty";
export const LAND_SPOTS: Record<LandId, { id: SpotId; who: CastId; label: string; x: number; y: number; flip?: boolean }[]> = {
  bazaar: [
    { id: "harbour", who: "bandit", label: "Harbour", x: 0.84, y: 0.66, flip: true },
    { id: "seaplane", who: "ravi", label: "Seaplane", x: 0.6, y: 0.75 },
  ],
  lifeguard: [
    { id: "surf", who: "teo", label: "Surf spot", x: 0.52, y: 0.6, flip: true },
    { id: "jetty", who: "bruno", label: "Jetty", x: 0.85, y: 0.7, flip: true },
  ],
  lighthouse: [],
  dunes: [],
  crater: [],
};
