// Backup codes: the whole save as one copy-paste string, so progress can move
// to another browser or device without accounts or a server. A checksum
// catches truncated or mistyped codes. Holds no secrets (public wallet address
// at most).
import { migrate, type ProgressionState } from "./progression.ts";

const PREFIX = "SOLTOPIA1";

function fnv1a(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

const toB64Url = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromB64Url = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

export function encodeSave(s: ProgressionState): string {
  const body = toB64Url(JSON.stringify(s));
  return `${PREFIX}.${body}.${fnv1a(body)}`;
}

export type DecodeResult = { ok: true; state: ProgressionState } | { ok: false; reason: string };

export function decodeSave(code: string): DecodeResult {
  const parts = code.replace(/\s+/g, "").split(".");
  if (parts.length !== 3 || parts[0] !== PREFIX) return { ok: false, reason: "That isn't a Soltopia backup code." };
  const [, body, sum] = parts;
  if (fnv1a(body) !== sum) return { ok: false, reason: "The code is incomplete or has a typo. Copy it again." };
  try {
    const raw = JSON.parse(fromB64Url(body));
    const state = migrate(raw);
    if (!(raw && typeof raw === "object" && "version" in raw) || (state.xp === 0 && Object.keys(state.missions).length === 0 && !state.profile.onboarded)) {
      return { ok: false, reason: "The code has no progress in it." };
    }
    return { ok: true, state };
  } catch {
    return { ok: false, reason: "The code couldn't be read." };
  }
}
