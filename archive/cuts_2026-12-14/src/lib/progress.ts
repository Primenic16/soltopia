"use client";
// Local progress (localStorage). Supabase replaces this later; keep the shape small.
import { useSyncExternalStore } from "react";
import { ALL_STEPS, type Unit } from "@/data/curriculum";

export interface Progress {
  started: boolean; // Sollie left the beach
  done: string[]; // finished step ids
  met: string[]; // land ids whose teacher said hello
  xp: number;
  streak: number; // days in a row = how high Sollie has climbed
  lastDay: string | null; // YYYY-MM-DD of the last finished lesson
}

const KEY = "soltopia.progress.v1";
const EMPTY: Progress = { started: false, done: [], met: [], xp: 0, streak: 0, lastDay: null };

let cache: Progress = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load(): Progress {
  if (loaded) return cache;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) cache = { ...EMPTY, ...JSON.parse(raw) };
  } catch {
    /* private mode or blocked storage: play without saving */
  }
  return cache;
}

function save(next: Progress) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function useProgress(): Progress {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    load,
    () => EMPTY,
  );
}

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local time

export const progress = {
  start() {
    save({ ...load(), started: true });
  },
  meet(landId: string) {
    const p = load();
    if (!p.met.includes(landId)) save({ ...p, met: [...p.met, landId] });
  },
  finish(stepId: string) {
    const p = load();
    const d = today();
    let streak = p.streak;
    if (p.lastDay !== d) {
      const y = new Date();
      y.setDate(y.getDate() - 1);
      streak = p.lastDay === y.toLocaleDateString("en-CA") ? p.streak + 1 : 1;
    }
    save({
      ...p,
      done: p.done.includes(stepId) ? p.done : [...p.done, stepId],
      xp: p.xp + 10,
      streak,
      lastDay: d,
    });
  },
  reset() {
    save(EMPTY);
  },
};

/** Steps done in a unit (0..steps.length) */
export const unitDone = (p: Progress, u: Unit) => u.steps.filter((s) => p.done.includes(s.id)).length;
export const unitComplete = (p: Progress, u: Unit) => unitDone(p, u) === u.steps.length;

/** Index in ALL_STEPS of the first unfinished step (= where Sollie stands). ALL_STEPS.length when all done. */
export function currentStepIndex(p: Progress): number {
  const i = ALL_STEPS.findIndex((s) => !p.done.includes(s.id));
  return i === -1 ? ALL_STEPS.length : i;
}

/** Map stop index: 0 = the beach start, k+1 = ALL_STEPS[k] */
export const sollieStop = (p: Progress) => (p.started ? Math.min(currentStepIndex(p), ALL_STEPS.length - 1) + 1 : 0);
