"use client";
// Level 1: the whole island. One pin per land, clouds over lands not reached yet.
// When a land is finished, the clouds over the next one lift and Sollie flies there.
import { useEffect, useState } from "react";
import { LANDS, type LandId } from "@/data/curriculum";
import { castImg, CAST } from "@/data/cast";
import { ISLAND_IMG, ISLAND_PINS, ISLAND_START, PIN_LIFT } from "@/data/landArt";

export function IslandScreen({
  reached,
  doneLands,
  arriving,
  onOpen,
  onLocked,
}: {
  /** index in LANDS of the furthest land reached */
  reached: number;
  doneLands: LandId[];
  /** set right after a land is finished: play the clouds-lift + fly animation */
  arriving: boolean;
  onOpen: (id: LandId) => void;
  onLocked: (id: LandId) => void;
}) {
  // During the arrival animation, show the old state first, then the new one.
  const [shownReached, setShownReached] = useState(arriving ? reached - 1 : reached);
  useEffect(() => {
    if (!arriving) {
      setShownReached(reached);
      return;
    }
    setShownReached(reached - 1);
    const t = setTimeout(() => setShownReached(reached), 700);
    return () => clearTimeout(t);
  }, [arriving, reached]);

  const at = shownReached >= 0 ? ISLAND_PINS[LANDS[shownReached].id] : ISLAND_START;

  return (
    <div className="island">
      <div className="island__frame">
        <img className="island__img" src={ISLAND_IMG} alt="Soltopia island, shaped like Mauritius" />
        {LANDS.map((l, i) => {
          const pin = ISLAND_PINS[l.id];
          const open = i <= shownReached;
          const done = doneLands.includes(l.id);
          return (
            <div key={l.id}>
              <div className={`island__clouds ${open ? "is-gone" : ""}`} style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }} aria-hidden>
                <svg viewBox="0 0 160 96" width="108" height="65">
                  <path d="M28 84 C 6 84, 4 58, 24 54 C 18 32, 44 22, 58 34 C 64 10, 100 8, 108 30 C 124 20, 148 32, 140 54 C 158 58, 156 84, 134 84 Z" fill="#fff" stroke="#2B1A3D" strokeWidth="4" strokeLinejoin="round" />
                  <path d="M40 70 C 60 76, 100 76, 122 68" fill="none" stroke="#D9CFF0" strokeWidth="5" strokeLinecap="round" />
                </svg>
              </div>
              <button
                type="button"
                className={`island-pin ${open ? "" : "is-locked"} ${done ? "is-done" : ""} ${i === shownReached ? "is-here" : ""}`}
                style={{ left: `${pin.x * 100}%`, top: `${(pin.y - PIN_LIFT) * 100}%` }}
                onClick={() => (open ? onOpen(l.id) : onLocked(l.id))}
                aria-label={`${l.place}, land ${l.num}${done ? ", done" : open ? "" : ", locked"}`}
              >
                {open ? (
                  <img src={castImg(l.teacher)} alt="" />
                ) : (
                  <span className="island-pin__lock" aria-hidden>
                    <svg viewBox="0 0 24 24" width="20" height="20"><rect x="5" y="10.5" width="14" height="10" rx="3" fill="#fff" stroke="#2B1A3D" strokeWidth="2.4" /><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5" fill="none" stroke="#2B1A3D" strokeWidth="2.4" /></svg>
                  </span>
                )}
                {done && (
                  <span className="island-pin__done">
                    <Check />
                  </span>
                )}
                {i === shownReached && (
                  <>
                    <b>{l.place}</b>
                    <small>
                      {CAST[l.teacher].name} · {l.topic}
                    </small>
                  </>
                )}
              </button>
            </div>
          );
        })}
        <div className="island__sollie" style={{ left: `${at.x * 100}%`, top: `${(at.y - (shownReached >= 0 ? PIN_LIFT : 0)) * 100}%` }} aria-hidden>
          <img src={castImg("sollie")} alt="" className="ink" />
        </div>
      </div>
    </div>
  );
}

const Check = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden>
    <circle cx="12" cy="12" r="11" fill="#14F195" stroke="#2B1A3D" strokeWidth="2.4" />
    <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#2B1A3D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
