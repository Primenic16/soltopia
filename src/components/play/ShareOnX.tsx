"use client";
// "Share on X" (owner 2026-12-13). Opens X with a prefilled post; the first share of the day pays
// EARN.shareX $TOPIA. Honour-based: we can't see whether the post went out, so it's capped at once a day.
import { useState } from "react";
import { progression, localDay, useProgression } from "@/lib/progressionStore";
import { readTopia, EARN } from "@/lib/topia";
import { registerRef, shareLink, shareUrl } from "@/lib/share";

/** A phone that can hand an image to the X app through the share sheet (Web Share with files). */
export function canShareFile(file: File | null | undefined): file is File {
  if (!file || typeof navigator === "undefined" || !navigator.canShare) return false;
  try {
    return window.matchMedia("(pointer: coarse)").matches && navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/**
 * `text` replaces the default post (moment cards pass what just happened); the site link is always added,
 * at `path` (default /play). With `file` on a phone, the share sheet attaches the image straight into X.
 */
export function ShareOnX({ className, text, path, file, onShared }: { className?: string; text?: string; path?: string; file?: File | null; onShared?: () => void }) {
  const p = useProgression();
  const [paid, setPaid] = useState<number | null>(null);
  const done = readTopia(p.topia).shareDay === localDay();
  return (
    <div className={`share-x ${className ?? ""}`}>
      <button
        type="button"
        className="share-x__btn"
        onClick={() => {
          if (canShareFile(file)) {
            // Called inside the tap (share needs the gesture); a cancelled sheet is fine. The reward stays honour-based.
            navigator.share({ files: [file], text: `${text ?? ""}\n\n${shareLink(path)}`.trim() }).catch(() => {});
          } else window.open(shareUrl(text, path), "_blank", "noopener,noreferrer");
          registerRef();
          setPaid(progression.shared());
          onShared?.();
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden width="18" height="18"><path fill="currentColor" d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77L17.75 3Zm-1.08 16.17h1.7L7.4 4.74H5.58l11.09 14.43Z" /></svg>
        Share on X
      </button>
      <p className="share-x__note" aria-live="polite">
        {paid ? `+${paid} $TOPIA. Thanks for sharing!` : done ? "Today's share reward is collected. Share again tomorrow for more." : `Share Soltopia once a day for +${EARN.shareX} $TOPIA.`}
      </p>
    </div>
  );
}
