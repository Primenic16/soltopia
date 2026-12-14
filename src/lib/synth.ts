"use client";
// Battle sound effects made in code with Web Audio (owner 2026-12-13: "VFX AND MUSIC + SOUND FOR EVERYTHING").
// No files, so no licences and nothing to download. Silent until the first tap and when sound is off
// (lib/sound.ts), and quiet by design: short, soft attacks, nothing piercing.
import { audio, isMuted, sfxOut } from "./sound.ts";

export type Fx = "hit" | "bigHit" | "hurt" | "heal" | "shield" | "boost" | "time" | "trick" | "ko" | "win" | "lose" | "tick" | "blocked";

type Ctx = { c: AudioContext; out: AudioNode; t: number };

function ready(): Ctx | null {
  const c = audio();
  const out = sfxOut();
  if (!c || !out || isMuted()) return null;
  if (c.state === "suspended") void c.resume();
  return { c, out, t: c.currentTime + 0.01 };
}

/** One oscillator note with a quick attack and an exponential fade. */
function tone(x: Ctx, o: { type: OscillatorType; f: number; to?: number; at?: number; dur: number; level: number; filter?: number }) {
  const at = x.t + (o.at ?? 0);
  const osc = x.c.createOscillator();
  const g = x.c.createGain();
  osc.type = o.type;
  osc.frequency.setValueAtTime(o.f, at);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + o.dur);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(o.level, at + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, at + o.dur);
  let node: AudioNode = osc;
  if (o.filter) {
    const lp = x.c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = o.filter;
    node = osc.connect(lp);
  }
  node.connect(g).connect(x.out);
  osc.start(at);
  osc.stop(at + o.dur + 0.05);
}

/** A burst of filtered noise (punches, whooshes, hats). */
function noise(x: Ctx, o: { at?: number; dur: number; level: number; type: BiquadFilterType; f: number; to?: number; q?: number }) {
  const at = x.t + (o.at ?? 0);
  const len = Math.max(1, Math.floor(x.c.sampleRate * o.dur));
  const buf = x.c.createBuffer(1, len, x.c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = x.c.createBufferSource();
  src.buffer = buf;
  const f = x.c.createBiquadFilter();
  f.type = o.type;
  f.frequency.setValueAtTime(o.f, at);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, at + o.dur);
  f.Q.value = o.q ?? 0.8;
  const g = x.c.createGain();
  g.gain.setValueAtTime(o.level, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + o.dur);
  src.connect(f).connect(g).connect(x.out);
  src.start(at);
}

const RECIPES: Record<Fx, (x: Ctx) => void> = {
  // A punch: low thump and a short slap.
  hit: (x) => {
    tone(x, { type: "sine", f: 150, to: 55, dur: 0.16, level: 0.7 });
    noise(x, { dur: 0.07, level: 0.45, type: "bandpass", f: 2200, q: 0.7 });
  },
  // A heavy hit: deeper, longer, with a crunch.
  bigHit: (x) => {
    tone(x, { type: "sine", f: 180, to: 40, dur: 0.3, level: 0.85 });
    noise(x, { dur: 0.16, level: 0.55, type: "lowpass", f: 3500, to: 400 });
    tone(x, { type: "square", f: 90, to: 50, dur: 0.12, level: 0.12, filter: 900 });
  },
  // Taking a hit: a dull thud and a little downward "oof".
  hurt: (x) => {
    tone(x, { type: "sine", f: 110, to: 50, dur: 0.18, level: 0.6 });
    tone(x, { type: "triangle", f: 420, to: 220, at: 0.03, dur: 0.14, level: 0.18 });
  },
  // A hit that a shield stopped: a glassy clink.
  blocked: (x) => {
    tone(x, { type: "sine", f: 1760, dur: 0.35, level: 0.22 });
    tone(x, { type: "sine", f: 2640, at: 0.01, dur: 0.25, level: 0.12 });
    noise(x, { dur: 0.05, level: 0.2, type: "highpass", f: 4000 });
  },
  // Heal: a rising bell arpeggio.
  heal: (x) => {
    [1047, 1319, 1568, 2093].forEach((f, k) => {
      tone(x, { type: "sine", f, at: k * 0.08, dur: 0.6, level: 0.22 });
      tone(x, { type: "sine", f: f * 2.01, at: k * 0.08, dur: 0.3, level: 0.06 });
    });
  },
  // Shield: a soft whoosh up, then a glassy ring.
  shield: (x) => {
    noise(x, { dur: 0.35, level: 0.3, type: "bandpass", f: 400, to: 3000, q: 1.2 });
    tone(x, { type: "sine", f: 880, at: 0.25, dur: 0.6, level: 0.18 });
    tone(x, { type: "sine", f: 1320, at: 0.25, dur: 0.5, level: 0.1 });
  },
  // Power-up: a rising buzz that opens up.
  boost: (x) => {
    tone(x, { type: "sawtooth", f: 180, to: 1100, dur: 0.45, level: 0.16, filter: 1800 });
    tone(x, { type: "square", f: 360, to: 2200, at: 0.05, dur: 0.4, level: 0.05, filter: 2500 });
    noise(x, { at: 0.35, dur: 0.12, level: 0.2, type: "highpass", f: 5000 });
  },
  // Time: tick-tock.
  time: (x) => {
    tone(x, { type: "square", f: 1200, dur: 0.05, level: 0.16, filter: 3000 });
    tone(x, { type: "square", f: 800, at: 0.22, dur: 0.05, level: 0.16, filter: 3000 });
    tone(x, { type: "sine", f: 1568, at: 0.42, dur: 0.4, level: 0.15 });
  },
  // A trick: quick sparkles.
  trick: (x) => {
    [2093, 2637, 2349, 3136, 2794].forEach((f, k) => tone(x, { type: "sine", f, at: k * 0.05, dur: 0.22, level: 0.12 }));
  },
  // Knockout: a falling whistle into a boom.
  ko: (x) => {
    tone(x, { type: "square", f: 700, to: 90, dur: 0.7, level: 0.1, filter: 1600 });
    tone(x, { type: "sine", f: 120, to: 35, at: 0.6, dur: 0.6, level: 0.8 });
    noise(x, { at: 0.6, dur: 0.5, level: 0.4, type: "lowpass", f: 1200, to: 200 });
  },
  // Victory fanfare: C-E-G-C, then a held chord.
  win: (x) => {
    [523, 659, 784].forEach((f, k) => tone(x, { type: "square", f, at: k * 0.12, dur: 0.14, level: 0.12, filter: 3000 }));
    [1047, 1319, 1568].forEach((f) => tone(x, { type: "square", f: f / 2, at: 0.36, dur: 0.9, level: 0.08, filter: 2500 }));
    tone(x, { type: "sine", f: 1047, at: 0.36, dur: 1.1, level: 0.2 });
  },
  // Loss: four slow falling notes.
  lose: (x) => {
    [392, 370, 349, 330].forEach((f, k) => tone(x, { type: "triangle", f, at: k * 0.28, dur: k === 3 ? 0.9 : 0.3, level: 0.22 }));
  },
  // The clock in its last seconds.
  tick: (x) => tone(x, { type: "square", f: 1500, dur: 0.035, level: 0.08, filter: 4000 }),
};

export function sfx(name: Fx) {
  const x = ready();
  if (x) RECIPES[name](x);
}
