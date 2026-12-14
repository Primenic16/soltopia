"use client";
// Night mode (owner 2026-12-14: "a toggle for night is cool too"). A deep-purple theme across the app.
// Day by default (owner 2026-12-14): night shows only when the player flips the moon switch; the pick is saved.
// The attribute goes on <html> before first paint (nightScript), so a night player never sees a light flash.
const KEY = "soltopia.night";
const listeners = new Set<() => void>();

/** The saved pick ("on" | "off"), or null when following the device. */
export function nightPick(): "on" | "off" | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "on" || v === "off" ? v : null;
  } catch {
    return null;
  }
}

export const isNight = () => {
  const p = nightPick();
  return p === "on";
};

function apply() {
  if (typeof document === "undefined") return;
  const on = isNight();
  document.documentElement.toggleAttribute("data-night", on);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", on ? "#36116a" : "#F7F2FF");
  for (const l of listeners) l();
}

export function setNight(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* storage off: still switch for this visit */
  }
  apply();
}

/** Calls `l` when the player switches night mode. Returns the unsubscribe. */
export function onNightChange(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Runs before first paint (in <head>). */
export const nightScript = `try{var n=localStorage.getItem("${KEY}");if(n==="on")document.documentElement.setAttribute("data-night","")}catch(e){}`;
