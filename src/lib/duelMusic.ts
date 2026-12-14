"use client";
// Duel rock for Arena fights (owner 2026-12-13: "the music hit hard", "you can use it"). Ported from the owner's own
// earlier duel game, which they wrote and no longer use. Everything is synthesised live with Web Audio, no files:
// distorted riff guitar, power chords, bass, rock drums with double kick, synth brass, a lead hook and a solo.
// Each song is built from sections (intro, riff, verse, pre, chorus, solo) so it evolves instead of looping a bar.
// All riffs and melodies are original; the lead hook is generated from a seed per track.
// lib/music.ts decides when it plays (first tap, music on, not muted, app in front) and owns the volume.

type Bus = AudioNode;
type Inst = (t: number, m: number, dur: number, v: number, b: Bus, mute?: boolean) => void;

let ac: AudioContext | null = null;
let out: GainNode | null = null;
let rev: ConvolverNode | null = null;
let dly: DelayNode | null = null;
let ambOut: GainNode | null = null;
let DIST: Float32Array<ArrayBuffer> | null = null;
let NB: AudioBuffer | null = null;
let gen = 0;
let oldBuses: GainNode[] = [];
let timer: ReturnType<typeof setInterval> | null = null;
let cur: (Theme & { id: string; m: [number, number, number][]; solo: number[]; b: Record<string, GainNode> }) | null = null;
let step = 0;
let nextT = 0;
/** True while a song fades out: it keeps playing under the next one (crossfade). */
let fading = false;
let ambNodes: AudioScheduledSourceNode[] = [];
let ambTimers: (ReturnType<typeof setTimeout> | { stop: () => void })[] = [];

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const A = () => ac!;

// ---------- buses ----------
function buses(dest: AudioNode) {
  const c = A();
  out = c.createGain();
  out.gain.value = 0;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 4;
  comp.attack.value = 0.006;
  comp.release.value = 0.18;
  const makeup = c.createGain();
  makeup.gain.value = 2.4;
  const lim = c.createDynamicsCompressor();
  lim.threshold.value = -4;
  lim.knee.value = 0;
  lim.ratio.value = 20;
  lim.attack.value = 0.002;
  lim.release.value = 0.1;
  out.connect(comp);
  comp.connect(makeup);
  makeup.connect(lim);
  lim.connect(dest);
  rev = c.createConvolver();
  const len = c.sampleRate * 3.4;
  const ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
  }
  rev.buffer = ir;
  const rg = c.createGain();
  rg.gain.value = 0.55;
  rev.connect(rg);
  rg.connect(out);
  dly = c.createDelay(1);
  const fb = c.createGain(), dg = c.createGain(), df = c.createBiquadFilter();
  df.type = "lowpass";
  df.frequency.value = 2400;
  dly.connect(df);
  df.connect(fb);
  fb.connect(dly);
  fb.gain.value = 0.3;
  df.connect(dg);
  dg.gain.value = 0.4;
  dg.connect(out);
  const cv = new Float32Array(2048);
  for (let i = 0; i < 2048; i++) cv[i] = Math.tanh((i / 1024 - 1) * 9) * 0.9;
  DIST = cv;
  ambOut = c.createGain();
  ambOut.gain.value = 0.35;
  ambOut.connect(out);
}
function chain(vol: number, { r = 0.25, d = 0, lp = 0, hp = 0 }: { r?: number; d?: number; lp?: number; hp?: number } = {}) {
  const c = A();
  const g = c.createGain();
  g.gain.value = vol;
  let head: AudioNode = g;
  if (hp) { const f = c.createBiquadFilter(); f.type = "highpass"; f.frequency.value = hp; head.connect(f); head = f; }
  if (lp) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lp; head.connect(f); head = f; }
  head.connect(out!);
  if (r) { const s = c.createGain(); s.gain.value = r; head.connect(s); s.connect(rev!); }
  if (d) { const s = c.createGain(); s.gain.value = d; head.connect(s); s.connect(dly!); }
  oldBuses.push(g);
  return g;
}
function noiseBuf() {
  if (NB) return NB;
  const c = A();
  NB = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = NB.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return NB;
}
function env(g: GainNode, t: number, a: number, peak: number, dec: number, sus: number, rel: number, dur: number) {
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.setTargetAtTime(peak * sus, t + a, dec);
  g.gain.setTargetAtTime(0, t + Math.max(a, dur), rel);
}
function osc(type: OscillatorType, f: number, t: number, stop: number, dest: AudioNode, detune = 0) {
  const o = A().createOscillator();
  o.type = type;
  o.frequency.value = f;
  o.detune.value = detune;
  o.connect(dest);
  o.start(t);
  o.stop(stop);
  return o;
}
function vib(t: number, stop: number, rate: number, depth: number, delay: number, targets: OscillatorNode[]) {
  const c = A();
  const l = c.createOscillator(), g = c.createGain();
  l.frequency.value = rate;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(depth, t + delay);
  l.connect(g);
  targets.forEach((o) => g.connect(o.detune));
  l.start(t);
  l.stop(stop);
}
function nz(t: number, dur: number, v: number, type: BiquadFilterType, freq: number, q: number, dest: AudioNode, slide?: number) {
  const c = A();
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noiseBuf();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  if (slide) f.frequency.exponentialRampToValueAtTime(slide, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(dest);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.start(t, Math.random());
  s.stop(t + dur + 0.05);
}
const gainTo = (b: AudioNode) => { const g = A().createGain(); g.connect(b); return g; };
const filt = (type: BiquadFilterType, f: number, q = 1) => { const x = A().createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };

// ---------- instruments: (t, midi, dur in seconds, velocity, bus) ----------
const I: Record<string, Inst> = {
  cello(t, m, dur, v, b) {
    const g = A().createGain(), body = filt("peaking", 280, 1.2), lp = filt("lowpass", 1700);
    body.gain.value = 6;
    g.connect(body); body.connect(lp); lp.connect(b);
    env(g, t, 0.025, v * 0.32, 0.12, 0.75, 0.07, dur);
    const a = osc("sawtooth", mtof(m), t, t + dur + 0.4, g, -4), c = osc("sawtooth", mtof(m), t, t + dur + 0.4, g, 5);
    vib(t, t + dur + 0.4, 5.5, 8, 0.25, [a, c]);
    nz(t, 0.06, v * 0.05, "bandpass", 2200, 1, b);
  },
  brass(t, m, dur, v, b) {
    const g = A().createGain(), lp = filt("lowpass", 400, 2);
    lp.frequency.setValueAtTime(400, t);
    lp.frequency.linearRampToValueAtTime(3200, t + 0.06);
    lp.frequency.setTargetAtTime(1500, t + 0.08, 0.2);
    g.connect(lp); lp.connect(b);
    env(g, t, 0.03, v * 0.2, 0.25, 0.75, 0.12, dur);
    [-6, 6].forEach((d) => osc("sawtooth", mtof(m), t, t + dur + 0.8, g, d));
    osc("square", mtof(m - 12), t, t + dur + 0.8, g);
  },
  guitar(t, m, dur, v, b, mute) {
    const c = A();
    const g = c.createGain(), sh = c.createWaveShaper(), cab = filt("lowpass", mute ? 1400 : 3200, 0.8), hp = filt("highpass", 90);
    sh.curve = DIST;
    const pre = c.createGain();
    pre.gain.value = 0.5;
    pre.connect(sh); sh.connect(cab); cab.connect(hp); hp.connect(g); g.connect(b);
    g.gain.setValueAtTime(v * 0.09, t);
    g.gain.setTargetAtTime(mute ? 0 : v * 0.07, t + 0.02, mute ? 0.05 : 0.4);
    g.gain.setTargetAtTime(0, t + dur, 0.06);
    [0, 7, 12].forEach((iv, i) => osc(i ? "sawtooth" : "square", mtof(m + iv), t, t + dur + 0.5, pre, i * 3));
  },
  piano(t, m, dur, v, b) {
    const f = mtof(m), dec = Math.max(0.6, 3.2 - (m - 48) * 0.04);
    for (const [r, a] of [[1, 1], [2, 0.35], [3, 0.18], [4.02, 0.08]]) {
      const g = gainTo(b);
      g.gain.setValueAtTime(v * 0.2 * a, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dec / r);
      osc(r === 1 ? "triangle" : "sine", f * r, t, t + dec, g, r === 1 ? 0 : 2);
    }
    nz(t, 0.03, v * 0.06, "bandpass", 3000, 1, b);
  },
  choir(t, m, dur, v, b) {
    const g = A().createGain();
    env(g, t, 0.45, v * 0.32, 0.6, 0.9, 0.9, dur);
    for (const [ff, q, a] of [[730, 8, 1], [1090, 9, 0.7], [2440, 12, 0.35]]) {
      const f = filt("bandpass", ff, q), fg = A().createGain();
      fg.gain.value = a;
      g.connect(f); f.connect(fg); fg.connect(b);
    }
    const os = [-8, 0, 9].map((d) => osc("sawtooth", mtof(m), t, t + dur + 3, g, d));
    vib(t, t + dur + 3, 4.8, 12, 0.4, os);
  },
  synth(t, m, dur, v, b) {
    const g = A().createGain(), lp = filt("lowpass", 2800, 4);
    g.connect(lp); lp.connect(b);
    env(g, t, 0.01, v * 0.13, 0.2, 0.6, 0.12, dur);
    const os = [-9, 9].map((d) => osc("sawtooth", mtof(m), t, t + dur + 0.5, g, d));
    vib(t, t + dur + 0.5, 6, 14, 0.18, os);
  },
  flute(t, m, dur, v, b) {
    const g = gainTo(b);
    env(g, t, 0.08, v * 0.2, 0.3, 0.8, 0.15, dur);
    const o = osc("sine", mtof(m), t, t + dur + 0.5, g);
    vib(t, t + dur + 0.5, 5, 14, 0.2, [o]);
    nz(t, dur, v * 0.025, "bandpass", mtof(m) * 2, 6, b);
  },
  duduk(t, m, dur, v, b) {
    const g = A().createGain(), f = filt("bandpass", 1100, 1.2);
    g.connect(f); f.connect(b);
    env(g, t, 0.06, v * 0.5, 0.3, 0.85, 0.15, dur);
    const o = osc("sawtooth", mtof(m) * 0.985, t, t + dur + 0.5, g);
    o.frequency.exponentialRampToValueAtTime(mtof(m), t + 0.12);
    vib(t, t + dur + 0.5, 5.5, 18, 0.25, [o]);
  },
  bass(t, m, dur, v, b) {
    const g = A().createGain(), lp = filt("lowpass", 900);
    lp.frequency.setValueAtTime(900, t);
    lp.frequency.exponentialRampToValueAtTime(260, t + 0.2);
    g.connect(lp); lp.connect(b);
    env(g, t, 0.005, v * 0.5, 0.15, 0.6, 0.05, dur);
    osc("sawtooth", mtof(m), t, t + dur + 0.3, g);
    osc("sine", mtof(m - 12), t, t + dur + 0.3, g);
  },
  bell(t, m, _dur, v, b) {
    for (const [r, a, d] of [[1, 1, 2.6], [2.76, 0.35, 1.2], [5.4, 0.18, 0.6]]) {
      const g = gainTo(b);
      g.gain.setValueAtTime(v * 0.13 * a, t);
      g.gain.exponentialRampToValueAtTime(0.0005, t + d);
      osc("sine", mtof(m) * r, t, t + d, g);
    }
  },
  arp(t, m, _dur, v, b) {
    const g = A().createGain(), f = filt("lowpass", 3500, 6);
    f.frequency.setValueAtTime(3500, t);
    f.frequency.exponentialRampToValueAtTime(500, t + 0.18);
    g.connect(f); f.connect(b);
    g.gain.setValueAtTime(v * 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc("square", mtof(m), t, t + 0.3, g);
  },
  supersaw(t, m, dur, v, b) {
    const g = A().createGain(), lp = filt("lowpass", 5200, 0.3);
    g.connect(lp); lp.connect(b);
    env(g, t, 0.01, v * 0.06, 0.3, 0.85, 0.18, dur);
    [-22, -14, -6, 0, 6, 14, 22].forEach((d) => osc("sawtooth", mtof(m), t, t + dur + 0.8, g, d));
  },
  leadgtr(t, m, dur, v, b) {
    const c = A();
    const pre = c.createGain(), sh = c.createWaveShaper(), cab = filt("lowpass", 3600, 1.2), g = c.createGain();
    sh.curve = DIST;
    pre.gain.value = 0.6;
    pre.connect(sh); sh.connect(cab); cab.connect(g); g.connect(b);
    env(g, t, 0.01, v * 0.07, 0.4, 0.8, 0.12, dur);
    const o = osc("sawtooth", mtof(m - 0.6), t, t + dur + 0.6, pre);
    o.frequency.setValueAtTime(mtof(m - 1), t);
    o.frequency.exponentialRampToValueAtTime(mtof(m), t + 0.06);
    vib(t, t + dur + 0.6, 6, 22, 0.22, [o]);
    osc("square", mtof(m), t, t + dur + 0.6, pre, 5);
  },
  pluck(t, m, _dur, v, b) {
    const g = A().createGain(), f = filt("lowpass", 5200, 5);
    f.frequency.setValueAtTime(5200, t);
    f.frequency.exponentialRampToValueAtTime(600, t + 0.2);
    g.connect(f); f.connect(b);
    g.gain.setValueAtTime(v * 0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    [-8, 8].forEach((d) => osc("sawtooth", mtof(m), t, t + 0.35, g, d));
  },
  // Single-note distorted riff guitar, doubled an octave down.
  riff(t, m, dur, v, b, mute) {
    const c = A();
    const pre = c.createGain(), sh = c.createWaveShaper(), cab = filt("lowpass", mute ? 1300 : 3000, 1), hp = filt("highpass", 80), g = c.createGain();
    sh.curve = DIST;
    pre.gain.value = 0.7;
    pre.connect(sh); sh.connect(cab); cab.connect(hp); hp.connect(g); g.connect(b);
    g.gain.setValueAtTime(v * 0.1, t);
    g.gain.setTargetAtTime(mute ? 0 : v * 0.08, t + 0.02, mute ? 0.045 : 0.3);
    g.gain.setTargetAtTime(0, t + dur, 0.05);
    osc("sawtooth", mtof(m), t, t + dur + 0.4, pre);
    osc("square", mtof(m - 12), t, t + dur + 0.4, pre, 4);
    osc("sawtooth", mtof(m), t, t + dur + 0.4, pre, 9);
  },
};

const D = {
  kick(t: number, v: number, b: Bus) {
    const g = gainTo(b);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    const o = osc("sine", 160, t, t + 0.45, g);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.1);
    nz(t, 0.02, v * 0.3, "highpass", 3000, 0.7, b);
  },
  snare(t: number, v: number, b: Bus) {
    nz(t, 0.22, v * 0.5, "bandpass", 1900, 0.6, b);
    nz(t, 0.12, v * 0.25, "highpass", 5000, 0.5, b);
    const g = gainTo(b);
    g.gain.setValueAtTime(v * 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc("triangle", 200, t, t + 0.12, g);
  },
  hat(t: number, v: number, b: Bus) { nz(t, 0.045, v * 0.14, "highpass", 8500, 0.6, b); },
  crash(t: number, v: number, b: Bus) { nz(t, 2.2, v * 0.22, "highpass", 5500, 0.4, b); nz(t, 1.4, v * 0.1, "bandpass", 3000, 0.5, b); },
  tom(t: number, v: number, b: Bus, f = 120) {
    const g = gainTo(b);
    g.gain.setValueAtTime(v * 0.8, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    const o = osc("sine", f, t, t + 0.55, g);
    o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.3);
  },
  taiko(t: number, v: number, b: Bus) {
    const g = gainTo(b);
    g.gain.setValueAtTime(v * 1.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    const o = osc("sine", 95, t, t + 1.3, g);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.35);
    nz(t, 0.3, v * 0.35, "lowpass", 500, 0.5, b);
  },
  anvil(t: number, v: number, b: Bus) {
    for (const [r, a] of [[1, 1], [2.7, 0.5], [4.2, 0.3]]) {
      const g = gainTo(b);
      g.gain.setValueAtTime(v * 0.07 * a, t);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.7);
      osc("sine", 1400 * r, t, t + 0.8, g);
    }
  },
  riser(t: number, dur: number, b: Bus) {
    const c = A();
    const s = c.createBufferSource(), f = filt("bandpass", 250, 2.5), g = c.createGain();
    s.buffer = noiseBuf();
    s.loop = true;
    f.frequency.setValueAtTime(250, t);
    f.frequency.exponentialRampToValueAtTime(7000, t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + dur * 0.95);
    g.gain.linearRampToValueAtTime(0, t + dur + 0.05);
    s.connect(f); f.connect(g); g.connect(b);
    s.start(t);
    s.stop(t + dur + 0.1);
  },
  ride(t: number, v: number, b: Bus) {
    nz(t, 0.5, v * 0.07, "highpass", 6500, 0.8, b);
    for (const [r, a] of [[1, 1], [1.48, 0.5]]) {
      const g = gainTo(b);
      g.gain.setValueAtTime(v * 0.03 * a, t);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.6);
      osc("square", 3200 * r, t, t + 0.6, g);
    }
  },
};

// ---------- ambience under each track ----------
function bed(type: BiquadFilterType, freq: number, q: number, vol: number, lfoRate = 0, lfoDepth = 0) {
  const c = A();
  const s = c.createBufferSource(), f = filt(type, freq, q), g = c.createGain();
  s.buffer = noiseBuf();
  s.loop = true;
  g.gain.value = 0;
  s.connect(f); f.connect(g); g.connect(ambOut!);
  s.start();
  g.gain.linearRampToValueAtTime(vol, c.currentTime + 2.5);
  if (lfoRate) {
    const l = c.createOscillator(), lg = c.createGain();
    l.frequency.value = lfoRate;
    lg.gain.value = lfoDepth;
    l.connect(lg); lg.connect(f.frequency);
    l.start();
    ambNodes.push(l);
  }
  ambNodes.push(s);
}
function every(min: number, max: number, fn: (t: number) => void) {
  let alive = true;
  const go = () => {
    if (!alive || !ac) return;
    try { fn(ac.currentTime + 0.05); } catch { /* a missed blip is fine */ }
    ambTimers.push(setTimeout(go, rnd(min, max)));
  };
  ambTimers.push(setTimeout(go, rnd(min, max) * 0.5));
  ambTimers.push({ stop: () => (alive = false) });
}
const AMB: Record<string, () => void> = {
  alarm() {
    every(9000, 15000, (t) => {
      const g = A().createGain(), f = filt("bandpass", 900, 1.5);
      g.connect(f); f.connect(rev!); f.connect(ambOut!);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05, t + 0.4);
      g.gain.linearRampToValueAtTime(0, t + 3.2);
      const o = osc("sawtooth", 620, t, t + 3.3, g);
      for (let i = 0; i < 4; i++) { o.frequency.linearRampToValueAtTime(880, t + i * 0.8 + 0.4); o.frequency.linearRampToValueAtTime(620, t + i * 0.8 + 0.8); }
    });
  },
  city() {
    bed("lowpass", 220, 0.5, 0.06);
    every(6000, 14000, (t) => { const g = gainTo(ambOut!); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.02, t + 1.2); g.gain.linearRampToValueAtTime(0, t + 3); osc("sine", rnd(300, 500), t, t + 3.2, g); });
  },
  birds() {
    every(900, 3800, (t) => {
      const n = 2 + Math.floor(rnd(0, 4)), f0 = rnd(2600, 4600);
      for (let i = 0; i < n; i++) {
        const tt = t + i * rnd(0.07, 0.14), g = gainTo(rev!);
        g.connect(ambOut!);
        g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(0.05, tt + 0.01); g.gain.exponentialRampToValueAtTime(0.001, tt + 0.09);
        const o = osc("sine", f0, tt, tt + 0.1, g);
        o.frequency.exponentialRampToValueAtTime(f0 * rnd(1.15, 1.5), tt + 0.06);
      }
    });
  },
  crickets() {
    every(1400, 3200, (t) => { for (let i = 0; i < 3; i++) { const tt = t + i * 0.055, g = gainTo(ambOut!); g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(0.018, tt + 0.008); g.gain.linearRampToValueAtTime(0, tt + 0.04); osc("sine", 4700, tt, tt + 0.05, g); } });
  },
  water() {
    bed("bandpass", 900, 0.6, 0.05, 0.13, 300);
    every(800, 2600, (t) => { const g = gainTo(ambOut!); g.connect(rev!); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); const o = osc("sine", rnd(700, 1400), t, t + 0.14, g); o.frequency.exponentialRampToValueAtTime(rnd(1500, 2500), t + 0.1); });
  },
  rain() {
    bed("lowpass", 5200, 0.2, 0.09);
    bed("highpass", 6500, 0.3, 0.035);
    every(150, 700, (t) => nz(t, 0.03, rnd(0.04, 0.1), "bandpass", rnd(2000, 5000), 3, ambOut!));
  },
  wind() { bed("bandpass", 500, 1.8, 0.07, 0.07, 350); },
  hum() {
    const c = A(), g = gainTo(ambOut!);
    g.gain.value = 0.022;
    ambNodes.push(osc("sine", 60, c.currentTime, c.currentTime + 3600, g), osc("sine", 120, c.currentTime, c.currentTime + 3600, g));
    bed("bandpass", 1600, 0.4, 0.025, 0.2, 200);
    every(2400, 6000, (t) => D.anvil(t, 0.3, ambOut!));
  },
  space() {
    const c = A(), g = gainTo(rev!);
    g.gain.value = 0.045;
    g.connect(ambOut!);
    const o = osc("sine", 55, c.currentTime, c.currentTime + 3600, g);
    const l = c.createOscillator(), lg = c.createGain();
    l.frequency.value = 0.05; lg.gain.value = 4; l.connect(lg); lg.connect(o.frequency); l.start();
    ambNodes.push(l, o);
    every(3000, 8000, (t) => { const gg = gainTo(dly!); gg.connect(ambOut!); gg.gain.setValueAtTime(0.03, t); gg.gain.exponentialRampToValueAtTime(0.001, t + 0.3); osc("sine", rnd(1200, 2400), t, t + 0.3, gg); });
  },
  drips() {
    every(700, 2200, (t) => { const g = gainTo(rev!); g.connect(ambOut!); g.gain.setValueAtTime(0.045, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); const o = osc("sine", rnd(1500, 2600), t, t + 0.22, g); o.frequency.exponentialRampToValueAtTime(rnd(700, 1100), t + 0.15); });
  },
  fire() {
    bed("lowpass", 800, 0.4, 0.03);
    every(80, 500, (t) => nz(t, 0.02, rnd(0.02, 0.07), "bandpass", rnd(1200, 3500), 2, ambOut!));
  },
  bleeps() {
    every(1500, 4000, (t) => { const g = gainTo(dly!); g.connect(ambOut!); g.gain.setValueAtTime(0.025, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08); osc("square", [1760, 2093, 2349][Math.floor(rnd(0, 3))], t, t + 0.09, g); });
  },
};
function clearAmb() {
  ambNodes.forEach((n) => { try { n.stop(); } catch { /* already stopped */ } });
  ambNodes = [];
  ambTimers.forEach((x) => (typeof x === "object" && x && "stop" in x ? x.stop() : clearTimeout(x as ReturnType<typeof setTimeout>)));
  ambTimers = [];
}

// ---------- songs ----------
// Riffs: [step, semitones from the chord root, length in 16ths, palm-muted].
const RIFFS: Record<string, [number, number, number, number][]> = {
  gallop: [[0, 0, 1, 1], [2, 0, 1, 1], [3, 0, 1, 1], [4, 0, 1, 1], [6, 0, 1, 1], [7, 0, 1, 1], [8, 3, 2, 0], [10, 5, 2, 0], [12, 0, 1, 1], [13, 0, 1, 1], [14, 7, 1, 0], [15, 6, 1, 0]],
  drive: [[0, 0, 2, 0], [2, 0, 1, 1], [3, 0, 1, 1], [4, 12, 2, 0], [6, 0, 1, 1], [7, 0, 1, 1], [8, 10, 2, 0], [10, 0, 1, 1], [11, 0, 1, 1], [12, 7, 2, 0], [14, 5, 1, 0], [15, 3, 1, 0]],
  stab: [[0, 0, 3, 0], [3, 0, 3, 0], [6, 0, 2, 0], [8, 1, 3, 0], [11, 1, 3, 0], [14, 3, 2, 0]],
  chug: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1], [4, 0, 1, 1], [5, 0, 1, 1], [6, 0, 1, 1], [8, 1, 2, 0], [10, 0, 1, 1], [12, 0, 1, 1], [13, 0, 1, 1], [14, -2, 2, 0]],
  tide: [[0, 0, 3, 0], [3, 7, 1, 0], [4, 12, 2, 0], [6, 10, 2, 0], [8, 7, 3, 0], [11, 3, 1, 0], [12, 5, 2, 0], [14, 3, 2, 0]],
  sync: [[0, 0, 1, 1], [2, 0, 1, 1], [3, 12, 1, 0], [6, 0, 1, 1], [7, 10, 1, 0], [8, 0, 1, 1], [10, 0, 1, 1], [11, 7, 1, 0], [14, 5, 1, 0], [15, 7, 1, 0]],
  march: [[0, 0, 2, 0], [2, 0, 1, 1], [3, 0, 1, 1], [4, 5, 2, 0], [6, 0, 1, 1], [7, 0, 1, 1], [8, 7, 2, 0], [10, 0, 1, 1], [11, 0, 1, 1], [12, 8, 2, 0], [14, 7, 2, 0]],
  creep: [[0, 0, 2, 1], [2, 1, 2, 0], [4, 0, 2, 1], [6, 3, 2, 0], [8, 0, 2, 1], [10, 1, 2, 0], [12, 6, 2, 0], [14, 5, 2, 0]],
  clash: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 12, 1, 0], [3, 0, 1, 1], [4, 0, 1, 1], [5, 11, 1, 0], [6, 0, 1, 1], [7, 0, 1, 1], [8, 10, 2, 0], [10, 6, 2, 0], [12, 7, 2, 0], [14, 1, 2, 0]],
  climb: [[0, 0, 2, 0], [2, 3, 2, 0], [4, 5, 2, 0], [6, 7, 2, 0], [8, 10, 2, 0], [10, 7, 2, 0], [12, 5, 2, 0], [14, 3, 1, 0], [15, 2, 1, 0]],
  hero: [[0, 0, 2, 0], [2, 7, 2, 0], [4, 12, 3, 0], [7, 10, 1, 0], [8, 7, 2, 0], [10, 5, 2, 0], [12, 7, 2, 0], [14, 0, 1, 1], [15, 0, 1, 1]],
  pulse: [[0, 0, 1, 1], [1, 12, 1, 0], [2, 0, 1, 1], [3, 12, 1, 0], [4, 0, 1, 1], [5, 10, 1, 0], [6, 0, 1, 1], [7, 7, 1, 0], [8, 0, 1, 1], [9, 12, 1, 0], [10, 0, 1, 1], [11, 15, 1, 0], [12, 0, 1, 1], [13, 12, 1, 0], [14, 10, 1, 0], [15, 7, 1, 0]],
  bounce: [[0, 0, 2, 0], [3, 0, 1, 1], [4, 7, 2, 0], [6, 0, 1, 1], [8, 12, 2, 0], [11, 0, 1, 1], [12, 9, 2, 0], [14, 7, 2, 0]],
  koto: [[0, 0, 3, 0], [3, 1, 1, 0], [4, 5, 2, 0], [6, 7, 2, 0], [8, 8, 3, 0], [11, 7, 1, 0], [12, 5, 2, 0], [14, 1, 2, 0]],
  outlaw: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 2, 0], [4, 3, 2, 0], [6, 0, 1, 1], [7, 0, 1, 1], [8, -2, 2, 0], [10, 0, 1, 1], [11, 0, 1, 1], [12, 5, 2, 0], [14, 3, 1, 0], [15, 1, 1, 0]],
};
const SCALES: Record<string, number[]> = { minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phrygdom: [0, 1, 4, 5, 7, 8, 10], mixo: [0, 2, 4, 5, 7, 9, 10], phryg: [0, 1, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11] };
const PR: Record<string, number[]> = { duel: [0, 5, 6, 4], descent: [0, 6, 5, 4], villain: [0, 5, 4, 4], dread: [0, 1, 0, 4], heroic: [0, 6, 2, 3], rise: [0, 3, 5, 4], anthem: [0, 4, 5, 3], orbit: [0, 5, 3, 6], shrine: [0, 1, 5, 0], outlaw: [0, 5, 6, 0], deep: [0, 5, 2, 6], bright: [0, 3, 4, 5], noir: [0, 1, 6, 4], war: [0, 6, 1, 4] };

type Theme = { key: number; scale: string; bpm: number; prog: string; riff: string; lead: string; amb: string[]; lift?: 1; arp?: 1; bells?: 1; brassy?: 1; villain?: 1; boss?: 1; taiko?: 1; pluckRiff?: 1 };
/** The songs, by internal id (never shown to players). */
export const DUEL_TRACKS = {
  duel: { key: 57, scale: "minor", bpm: 150, prog: "duel", riff: "drive", lead: "leadgtr", amb: [] },
  candles: { key: 55, scale: "minor", bpm: 158, prog: "duel", riff: "gallop", lead: "leadgtr", lift: 1, amb: [] },
  "moon-base": { key: 57, scale: "minor", bpm: 140, prog: "rise", riff: "climb", lead: "synth", arp: 1, amb: ["space"] },
  "cold-vault": { key: 59, scale: "minor", bpm: 144, prog: "rise", riff: "climb", lead: "leadgtr", amb: ["wind"] },
  "bear-market": { key: 52, scale: "phrygdom", bpm: 132, prog: "dread", riff: "stab", lead: "leadgtr", amb: ["wind"] },
  "red-market": { key: 50, scale: "phrygdom", bpm: 176, prog: "dread", riff: "chug", lead: "leadgtr", villain: 1, brassy: 1, lift: 1, boss: 1, amb: ["alarm"] },
  forge: { key: 48, scale: "minor", bpm: 126, prog: "villain", riff: "chug", lead: "leadgtr", villain: 1, amb: ["fire"] },
  harbor: { key: 56, scale: "minor", bpm: 150, prog: "rise", riff: "sync", lead: "supersaw", arp: 1, amb: ["rain", "city"] },
  orbital: { key: 53, scale: "minor", bpm: 134, prog: "orbit", riff: "pulse", lead: "synth", arp: 1, bells: 1, amb: ["space", "bleeps"] },
  plaza: { key: 60, scale: "mixo", bpm: 166, prog: "anthem", riff: "bounce", lead: "leadgtr", brassy: 1, lift: 1, amb: ["city", "birds"] },
  dojo: { key: 51, scale: "phryg", bpm: 140, prog: "shrine", riff: "koto", lead: "flute", pluckRiff: 1, taiko: 1, amb: ["water", "crickets"] },
  "sunken-vault": { key: 50, scale: "dorian", bpm: 128, prog: "deep", riff: "tide", lead: "choir", bells: 1, amb: ["water", "drips"] },
  square: { key: 58, scale: "dorian", bpm: 142, prog: "bright", riff: "march", lead: "piano", brassy: 1, amb: ["water", "city"] },
  "war-boulevard": { key: 52, scale: "phrygdom", bpm: 172, prog: "war", riff: "clash", lead: "leadgtr", brassy: 1, lift: 1, taiko: 1, amb: ["city"] },
  backstage: { key: 50, scale: "harm", bpm: 132, prog: "noir", riff: "creep", lead: "cello", villain: 1, amb: ["hum", "city"] },
  hideout: { key: 50, scale: "phryg", bpm: 168, prog: "villain", riff: "creep", lead: "supersaw", brassy: 1, lift: 1, taiko: 1, arp: 1, amb: ["city"] },
} satisfies Record<string, Theme>;
export type DuelTrackId = keyof typeof DUEL_TRACKS;

const FORM: [string, number][] = [["intro", 4], ["riff", 4], ["verse", 8], ["pre", 4], ["chorus", 8], ["riff", 4], ["verse", 8], ["pre", 4], ["chorus2", 8], ["solo", 8], ["chorus2", 8]];

function sn(th: Theme, deg: number, oct: number, lift = 0, chordDeg = 0) {
  const sc = SCALES[th.scale], o = Math.floor(deg / 7), d = ((deg % 7) + 7) % 7;
  let semi = sc[d];
  if (th.scale === "minor" && ((chordDeg % 7) + 7) % 7 === 4 && d === 6) semi = 11; // harmonic-minor V
  return th.key + lift + (oct - 4) * 12 + o * 12 + semi;
}
function motif(seed: number): [number, number, number][] {
  let x = seed * 7919 + 101;
  const r = () => (x = (x * 9301 + 49297) % 233280) / 233280;
  const rh = [
    [[0, 3], [3, 3], [6, 2], [8, 6], [14, 2], [16, 4], [20, 2], [22, 2], [24, 8]],
    [[0, 2], [2, 2], [4, 4], [8, 4], [12, 4], [16, 6], [22, 2], [24, 4], [28, 4]],
    [[0, 6], [6, 2], [8, 2], [10, 2], [12, 4], [16, 3], [19, 3], [22, 2], [24, 8]],
  ][Math.floor(r() * 3)];
  const sh = [[0, 7, 6, 4, 2, 4, 5, 4, 2], [4, 2, 4, 7, 6, 4, 2, 1, 0], [0, 2, 4, 5, 4, 7, 9, 7, 4], [7, 4, 0, 4, 5, 4, 2, 4, 0]][Math.floor(r() * 4)];
  return rh.map(([s, l], i) => [s, l, sh[i % sh.length]]);
}
function soloLine(seed: number) {
  let x = seed * 31 + 7;
  const r = () => (x = (x * 9301 + 49297) % 233280) / 233280;
  const line: number[] = [];
  let d = 4;
  for (let i = 0; i < 32; i++) {
    d += [-1, 1, 1, 2, -2, -1, 1, 0][Math.floor(r() * 8)];
    d = Math.max(0, Math.min(12, d));
    line.push(d);
  }
  return line;
}

function step16(th: NonNullable<typeof cur>, t: number, s: number, bar: number, sec: string, sb: number, sl: number, sx: number) {
  const B = th.b, P = PR[th.prog], deg = P[bar % P.length], beat = s % 4 === 0, e8 = s % 2 === 0, last = sb === sl - 1;
  const lift = sec === "chorus2" && th.lift ? 1 : 0;
  const root = sn(th, deg, 3, lift, deg), boss = !!th.boss, chorus = /chorus/.test(sec);
  if (s === 0 && sb === 0 && sec !== "intro") {
    D.crash(t, 1, B.drums);
    if (chorus || sec === "solo") I.guitar(t, root - 12, sx * 6, 1, B.gtr, false);
  }
  // Drums.
  if (sec === "intro") {
    if (sb >= 2) { if (beat) D.kick(t, 1, B.drums); if (s === 4 || s === 12) D.snare(t, 0.9, B.drums); if (e8) D.hat(t, 0.6, B.drums); }
    if (last && s >= 8) D.tom(t, 0.9, B.drums, 200 - (s - 8) * 18);
  } else if (sec === "pre") {
    if (beat) D.kick(t, 1, B.drums);
    if (e8) D.snare(t, last ? 0.4 + s * 0.035 : 0.5, B.drums);
    if (last && s === 0) D.riser(t, sx * 16, B.drums);
  } else {
    const dbl = chorus || boss || sec === "solo";
    if (dbl ? s % 2 === 0 || (boss && s % 4 === 3) : "x.....x.x......."[s] === "x") D.kick(t, 1, B.drums);
    if (s === 4 || s === 12) D.snare(t, 1, B.drums);
    (chorus ? D.ride : D.hat)(t, s % 4 === 2 ? 1 : 0.6, B.drums);
    if (last && s >= 12) D.tom(t, 0.9, B.drums, 190 - (s - 12) * 28);
  }
  if ((th.boss || th.taiko) && sec !== "intro" && (s === 0 || (chorus && s === 8))) D.taiko(t, th.boss ? 0.9 : 0.7, B.drums);
  // Bass locks to the riff.
  if ((sec !== "intro" || sb >= 2) && e8) I.bass(t, root - 12, sx * 1.7, s === 0 ? 1 : 0.8, B.bass);
  // The riff (intro, riff, verse); power chords (pre, chorus, solo).
  if (sec === "intro" || sec === "riff" || sec === "verse") {
    for (const [st, semi, len, mute] of RIFFS[th.riff]) if (st === s) {
      I.riff(t, root + semi, sx * len, mute ? 0.85 : 1, B.gtr, !!mute);
      if (th.pluckRiff && !mute) I.pluck(t, root + semi + 24, sx * len, 0.9, B.arp);
    }
  } else if (sec === "pre") {
    if (beat) I.guitar(t, root - 12, sx * 3.6, 1, B.gtr, false);
  } else {
    const hit = "x..x..x...x.x...";
    if (hit[s] === "x") I.guitar(t, root - 12, sx * 2.6, 1, B.gtr, false);
    else if (e8) I.guitar(t, root - 12, sx * 1.2, 0.7, B.gtr, true);
  }
  // Synth-brass stabs.
  if ((chorus || sec === "pre") && (s === 0 || s === 6 || s === 10)) [0, 2, 4].forEach((k) => I.brass(t, sn(th, deg + k, 5, lift, deg), sx * (s ? 2 : 3), th.brassy ? 0.8 : 0.55, B.brass));
  if (th.villain && chorus && s === 14) I.brass(t, root + 6 + 12, sx * 2, 0.6, B.brass);
  if (th.bells && chorus && (s === 0 || s === 8)) I.bell(t, sn(th, deg + (s ? 4 : 0), 6, lift, deg), sx * 6, 0.5, B.arp);
  if (th.arp && sec !== "intro") { const a = [0, 2, 4, 7]; I.arp(t, sn(th, deg + a[s % 4] + (s >= 8 ? 7 : 0), 5, lift, deg), sx, 0.6, B.arp); }
  // Lead hook.
  if (chorus || (sec === "verse" && sb >= 4)) for (const [at, len, c] of th.m) if (at === (sb % 2) * 16 + s) {
    if (sec === "verse" && at % 8 !== 0) continue;
    const d = sb >= sl - 1 && at >= 24 ? 7 : c;
    I[th.lead](t, sn(th, deg + d, 5, lift, deg), sx * len, 1, B.lead);
    if (chorus && th.lead !== "leadgtr") I.leadgtr(t, sn(th, deg + d, 4, lift, deg), sx * len, 0.55, B.lead);
  }
  // Guitar solo.
  if (sec === "solo") {
    if (sb < sl - 1 || s < 12) I.leadgtr(t, sn(th, deg + th.solo[(sb * 16 + s) % 32], 5, 0, deg), sx * 1.1, 0.85, B.lead);
    else if (s === 12) I.leadgtr(t, sn(th, deg + 7, 5, 0, deg), sx * 4, 1, B.lead);
  }
}
function tick() {
  if (!cur || !ac) return;
  const th = cur, sx = 60 / th.bpm / 4, total = FORM.reduce((a, f) => a + f[1], 0), loopFrom = FORM[0][1];
  while (nextT < ac.currentTime + 0.15) {
    const bar = Math.floor(step / 16), s = step % 16;
    const b = bar >= total ? loopFrom + ((bar - total) % (total - loopFrom)) : bar;
    let i = 0, acc = 0;
    for (i = 0; i < FORM.length; i++) { if (b < acc + FORM[i][1]) break; acc += FORM[i][1]; }
    try { step16(th, nextT, s, bar, FORM[i][0], b - acc, FORM[i][1], sx); } catch { /* skip a bad step, keep the song going */ }
    nextT += sx;
    step++;
  }
}

/** Starts a song (fading out the current one). `dest` is the music bus in lib/music.ts. */
export function playDuel(id: DuelTrackId, ctx: AudioContext, dest: AudioNode) {
  if (!ac) { ac = ctx; buses(dest); }
  if (cur && cur.id === id && !fading) return;
  const now = ac.currentTime, my = ++gen;
  out!.gain.cancelScheduledValues(now);
  out!.gain.setTargetAtTime(0, now, 0.25);
  setTimeout(() => {
    if (my !== gen || !ac) return;
    oldBuses.forEach((b) => { try { b.disconnect(); } catch { /* gone */ } });
    oldBuses = [];
    clearAmb();
    fading = false;
    const th: Theme = DUEL_TRACKS[id];
    const b = { gtr: chain(0.8, { r: 0.1, hp: 90 }), bass: chain(0.85, { r: 0.04 }), lead: chain(0.9, { r: 0.35, d: 0.22 }), brass: chain(0.65, { r: 0.3 }), arp: chain(0.5, { r: 0.25, d: 0.3 }), drums: chain(1, { r: 0.14 }) };
    cur = { ...th, id, m: motif(id.length * 37 + th.key * 3 + th.bpm), solo: soloLine(th.key + th.bpm), b };
    step = 0;
    nextT = ac.currentTime + 0.1;
    th.amb.forEach((a) => AMB[a]?.());
    out!.gain.setTargetAtTime(1, ac.currentTime, 0.6);
    if (!timer) timer = setInterval(() => { if (ac?.state === "running") tick(); else if (ac) nextT = ac.currentTime + 0.05; }, 25);
  }, cur ? 600 : 30);
}
/** Fades the song out over about two seconds while it keeps playing, then stops scheduling. */
export function stopDuel() {
  if (!ac || !out || !cur) return;
  const my = ++gen;
  fading = true;
  out.gain.cancelScheduledValues(ac.currentTime);
  out.gain.setTargetAtTime(0, ac.currentTime, 0.6);
  setTimeout(() => {
    if (my !== gen) return;
    cur = null;
    fading = false;
    clearAmb();
    if (timer) clearInterval(timer);
    timer = null;
  }, 2600);
}
export const duelPlaying = () => cur?.id ?? null;
