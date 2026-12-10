"use client";
// The player's picture: one of our flat avatars, or their own photo (kept on this device only).
import { useSyncExternalStore } from "react";

export type AvatarChoice = { kind: "preset"; id: number } | { kind: "photo"; data: string };

const KEY = "soltopia.avatar.v1";
const DEFAULT: AvatarChoice = { kind: "preset", id: 0 };

let cache: AvatarChoice = DEFAULT;
let loaded = false;
const listeners = new Set<() => void>();

function load(): AvatarChoice {
  if (loaded) return cache;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) cache = JSON.parse(raw);
  } catch {
    /* blocked storage: keep the default */
  }
  return cache;
}

function save(next: AvatarChoice) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* too big or blocked: still use it for this visit */
  }
  listeners.forEach((l) => l());
}

export function useAvatar(): AvatarChoice {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    load,
    () => DEFAULT,
  );
}

export const avatar = {
  pick(id: number) {
    save({ kind: "preset", id });
  },
  /** Crop the photo to a centred square, shrink it to 192px and keep it as a small JPEG. */
  async upload(file: File) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((ok, fail) => {
        const i = new Image();
        i.onload = () => ok(i);
        i.onerror = fail;
        i.src = url;
      });
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const c = document.createElement("canvas");
      c.width = c.height = 192;
      c.getContext("2d")!.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 192, 192);
      save({ kind: "photo", data: c.toDataURL("image/jpeg", 0.85) });
    } finally {
      URL.revokeObjectURL(url);
    }
  },
};
