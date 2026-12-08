// Geometry of the island map. Map units: width W = 400, height H (computed).
// "alt" = altitude from the bottom of the map; y = H - alt (SVG coordinates).
import { LANDS, ALL_UNITS, type LandId } from "@/data/curriculum";

export const W = 400;
const SEA_BOTTOM = 70; // open sea under the island
const START_BAND = 300; // beach + start point
const LAND_HEAD = 215; // room for the land sign at the entrance
const STEP = 84; // vertical gap between stops
const LAND_TAIL = 40;
const TOP_BAND = 330; // summit + sky

export interface Band {
  id: LandId;
  from: number; // alt where the land starts
  to: number; // alt where it ends
  signAlt: number;
}

const bands: Band[] = [];
{
  let a = SEA_BOTTOM + START_BAND;
  for (const land of LANDS) {
    const h = LAND_HEAD + land.units.length * STEP + LAND_TAIL;
    bands.push({ id: land.id, from: a, to: a + h, signAlt: a + 80 });
    a += h;
  }
}
export const BANDS = bands;
export const H = bands[bands.length - 1].to + TOP_BAND;
export const ISLAND_BOTTOM = SEA_BOTTOM + 25;
export const ISLAND_TOP = H - 95;
export const band = (id: LandId) => bands.find((b) => b.id === id)!;
const mid = (b: Band) => (b.from + b.to) / 2;

// ---------- coast ----------
const gauss = (x: number, c: number, s: number) => Math.exp(-((x - c) ** 2) / (2 * s * s));

/** Left coast x at altitude a (before caps). */
export function coastL(a: number) {
  const lg = band("lifeguard");
  return (
    40 +
    9 * Math.sin(a / 71) +
    5 * Math.sin(a / 23 + 1) +
    120 * gauss(a, mid(lg) + 40, 150) + // the lagoon bay at Lifeguard Beach
    narrow(a)
  );
}
/** Right coast x at altitude a. */
export function coastR(a: number) {
  const lh = band("lighthouse");
  return (
    360 -
    9 * Math.sin(a / 83 + 2) -
    5 * Math.sin(a / 29) +
    34 * gauss(a, mid(lh) + 120, 90) - // the lighthouse cape
    narrow(a)
  );
}
/** The island gets narrower near the volcano summit. */
function narrow(a: number) {
  const t = Math.max(0, (a - (H - 520)) / 425);
  return 70 * t * t;
}

/** Closed island outline, offset outwards by d (negative = inset). */
export function islandOutline(d: number): [number, number][] {
  const pts: [number, number][] = [];
  const lo = ISLAND_BOTTOM + 90;
  const hi = ISLAND_TOP - 90;
  // left side, bottom -> top
  for (let a = lo; a <= hi; a += 18) pts.push([coastL(a) - d, H - a]);
  // top cap
  capPoints(coastL(hi) - d, coastR(hi) + d, H - hi, 90 + d, -1).forEach((p) => pts.push(p));
  // right side, top -> bottom
  for (let a = hi; a >= lo; a -= 18) pts.push([coastR(a) + d, H - a]);
  // bottom cap
  capPoints(coastR(lo) + d, coastL(lo) - d, H - lo, 90 + d, 1).forEach((p) => pts.push(p));
  return pts;
}

function capPoints(x0: number, x1: number, y: number, ry: number, dir: 1 | -1) {
  const out: [number, number][] = [];
  const cx = (x0 + x1) / 2;
  const rx = Math.abs(x1 - x0) / 2;
  const sgn = x1 > x0 ? 1 : -1;
  for (let i = 1; i < 14; i++) {
    const t = (i / 14) * Math.PI;
    out.push([cx - sgn * rx * Math.cos(t), y + dir * ry * Math.sin(t)]);
  }
  return out;
}

/** Smooth closed path through points (Catmull-Rom -> cubic Bezier). */
export function smoothClosed(pts: [number, number][]) {
  const n = pts.length;
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    d += bez(p0, p1, p2, p3);
  }
  return d + "Z";
}
export function smoothOpen(pts: [number, number][]) {
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    d += bez(pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]);
  }
  return d;
}
function bez(p0: number[], p1: number[], p2: number[], p3: number[]) {
  const c1x = p1[0] + (p2[0] - p0[0]) / 6;
  const c1y = p1[1] + (p2[1] - p0[1]) / 6;
  const c2x = p2[0] - (p3[0] - p1[0]) / 6;
  const c2y = p2[1] - (p3[1] - p1[1]) / 6;
  return `C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
}

// ---------- stops ----------
export interface StopPos {
  x: number;
  y: number;
  alt: number;
}

const startAlt = SEA_BOTTOM + 150;
const stops: StopPos[] = [{ x: 200, y: H - startAlt, alt: startAlt }];
{
  let i = 0;
  for (const land of LANDS) {
    const b = band(land.id);
    land.units.forEach((_, k) => {
      const alt = b.from + LAND_HEAD + k * STEP;
      const swing = Math.sin(i * 0.78 + 0.6);
      const lo = coastL(alt) + 58;
      const hi = coastR(alt) - 58;
      const x = lo + ((swing + 1) / 2) * (hi - lo);
      stops.push({ x, y: H - alt, alt });
      i++;
    });
  }
}
/** stops[0] = beach start, stops[k+1] = ALL_UNITS[k] */
export const STOPS = stops;
if (STOPS.length !== ALL_UNITS.length + 1) throw new Error("stop count mismatch");

/** Path x at a given altitude (linear between stops), used to keep scenery off the road. */
export function pathXAt(alt: number) {
  if (alt <= STOPS[0].alt) return STOPS[0].x;
  for (let i = 1; i < STOPS.length; i++) {
    if (alt <= STOPS[i].alt) {
      const a = STOPS[i - 1];
      const b = STOPS[i];
      const t = (alt - a.alt) / (b.alt - a.alt);
      return a.x + t * (b.x - a.x);
    }
  }
  return STOPS[STOPS.length - 1].x;
}

/** Densely sampled road for Sollie's walk; index of each stop in the samples. */
export const ROAD_SAMPLES: [number, number][] = [];
export const STOP_SAMPLE: number[] = [];
{
  const P = STOPS.map((s) => [s.x, s.y]);
  const N = 24;
  for (let i = 0; i < P.length - 1; i++) {
    STOP_SAMPLE.push(ROAD_SAMPLES.length);
    const p0 = P[Math.max(0, i - 1)];
    const p1 = P[i];
    const p2 = P[i + 1];
    const p3 = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < N; k++) {
      const t = k / N;
      ROAD_SAMPLES.push(catmull(p0, p1, p2, p3, t));
    }
  }
  STOP_SAMPLE.push(ROAD_SAMPLES.length);
  ROAD_SAMPLES.push([P[P.length - 1][0], P[P.length - 1][1]]);
}
function catmull(p0: number[], p1: number[], p2: number[], p3: number[], t: number): [number, number] {
  const t2 = t * t;
  const t3 = t2 * t;
  const f = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
}

export const ROAD_D = smoothOpen(STOPS.map((s) => [s.x, s.y]));
export const roadUpTo = (stop: number) => smoothOpen(STOPS.slice(0, stop + 1).map((s) => [s.x, s.y]));
