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
  lighthouse: { ground: "#92D367", deco: ["#FFFFFF", "#C9A6FF", "#FFC94D"], sky: "#8FB8F0" },
  dunes: { ground: "#FDD195", deco: ["#C9A6FF", "#FF8FB0", "#14F195"], sky: "#FFC7D9" },
  crater: { ground: "#93DA5F", deco: ["#14F195", "#9945FF", "#FFFFFF"], sky: "#B9A6F0" },
};

/**
 * Where each land sits on the island picture, as a fraction of its width/height.
 * The picture is painted on the true Mauritius coast (tools/island_map/), so these
 * are the painted landmarks, which sit close to the real towns.
 */
export const ISLAND_PINS: Record<LandId, { x: number; y: number }> = {
  bazaar: { x: 0.43, y: 0.41 }, // Port Louis
  lifeguard: { x: 0.25, y: 0.545 }, // Flic en Flac
  lighthouse: { x: 0.18, y: 0.765 }, // Le Morne
  dunes: { x: 0.34, y: 0.7 }, // Chamarel
  crater: { x: 0.51, y: 0.6 }, // Trou aux Cerfs
};
/** The beach where Sollie starts (Grand Baie). */
export const ISLAND_START = { x: 0.58, y: 0.27 };

/** Side characters that live in a land (tap them in the scene). */
export type SpotId = "harbour" | "seaplane" | "surf" | "jetty";
export const LAND_SPOTS: Record<LandId, { id: SpotId; who: CastId; label: string; x: number; y: number }[]> = {
  bazaar: [
    { id: "harbour", who: "bandit", label: "Harbour", x: 0.84, y: 0.2 },
    { id: "seaplane", who: "ravi", label: "Seaplane", x: 0.14, y: 0.12 },
  ],
  lifeguard: [
    { id: "surf", who: "teo", label: "Surf spot", x: 0.66, y: 0.12 },
    { id: "jetty", who: "bruno", label: "Jetty", x: 0.88, y: 0.18 },
  ],
  lighthouse: [],
  dunes: [],
  crater: [],
};
