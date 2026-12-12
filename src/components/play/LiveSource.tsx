"use client";
// Tap-to-source (owner 2026-12-12): tap or long-press any live number to see where it came from:
// "Live from CoinGecko · <dataset> · updated N min ago". One component for the whole game.
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { sourceText } from "@/lib/market/source";
import { CoinGeckoMark } from "./CoinGecko";

type Props = {
  /** The CoinGecko endpoint the number came from, e.g. "/coins/markets" or "/global". */
  endpoint: string;
  /** ISO time our server fetched it. */
  fetchedAt: string;
  children: ReactNode;
  className?: string;
  /** "chip": a small "Live data" pill for text that holds several numbers (Desk story, live questions). */
  variant?: "inline" | "chip";
};

/** Wraps a live number: a tap (or long-press) shows its source for a few seconds. */
export function LiveSource({ endpoint, fetchedAt, children, className = "", variant = "inline" }: Props) {
  const [text, setText] = useState<string | null>(null);
  const ref = useRef<HTMLSpanElement>(null);
  const id = useId();
  useEffect(() => {
    if (!text) return;
    const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setText(null); // tapping elsewhere closes it
    const t = setTimeout(() => setText(null), 5000);
    document.addEventListener("pointerdown", close);
    return () => {
      clearTimeout(t);
      document.removeEventListener("pointerdown", close);
    };
  }, [text]);
  const show = () => setText((cur) => (cur ? null : sourceText(endpoint, fetchedAt, Date.now())));

  return (
    <span ref={ref} className={`live-src live-src--${variant} ${className}`}>
      <button
        type="button"
        className="live-src__btn"
        aria-describedby={text ? id : undefined}
        aria-label={variant === "chip" ? "Where this live data comes from" : undefined}
        onClick={(e) => {
          e.stopPropagation();
          show();
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          if (!text) show();
        }}
      >
        {variant === "chip" && <CoinGeckoMark />}
        {children}
      </button>
      {/* A toast above the nav bar, portalled to <body> so no card or animation layer can cover or clip it. */}
      {text &&
        createPortal(
          <span id={id} role="status" className="live-src__tip">
            <CoinGeckoMark />
            {text}
          </span>,
          document.body,
        )}
    </span>
  );
}
