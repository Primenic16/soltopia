"use client";
// When $TOPIA lands: a "+N $TOPIA" toast that pops in at the top of the screen and fades out,
// then on the results card the breakdown (right answers, mission finished, streak…) and any chest.
import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CHESTS, type TopiaGain } from "@/lib/topia";

export function TopiaToast({ amount }: { amount: number }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    setShown(true);
    const t = setTimeout(() => setShown(false), 3200);
    return () => clearTimeout(t);
  }, []);
  if (!shown || amount <= 0) return null;
  return createPortal(
    <div className="topia-toast" role="status" aria-live="polite">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/topia-coin.webp" alt="" />
      <b>+{amount} $TOPIA</b>
      <span className="topia-toast__spark" aria-hidden>
        <i /><i /><i /><i /><i />
      </span>
    </div>,
    document.body,
  );
}

export function TopiaLine({ gain }: { gain?: TopiaGain }) {
  if (!gain || (!gain.topia && !gain.chest)) return null;
  return (
    <div className="topia-line">
      <TopiaToast amount={gain.topia} />
      {gain.topia > 0 && (
        <>
          {gain.cut && (
            <p className={`topia-line__cut${gain.cut.pct === 100 ? " is-full" : ""}`}>
              {gain.cut.pct === 100 ? (
                <>
                  <b>All {gain.cut.total} right:</b> full $TOPIA bonus
                </>
              ) : (
                <>
                  <b>
                    {gain.cut.total - gain.cut.correct} wrong {gain.cut.total - gain.cut.correct === 1 ? "answer" : "answers"}:
                  </b>{" "}
                  {gain.cut.pct}% of the $TOPIA bonus
                </>
              )}
            </p>
          )}
          <p>
            <span className="topia-coin" aria-hidden /> <b>+{gain.topia} $TOPIA</b>
          </p>
          {gain.lines && gain.lines.length > 1 && (
            <ul className="topia-line__parts">
              {gain.lines.map((l) => (
                <li key={l.label}>
                  <span>{l.label}</span>
                  <b>+{l.topia}</b>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {gain.chest && (
        <p className="topia-line__chest">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={CHESTS[gain.chest].closed} alt="" />
          <span>
            You earned a <b>{CHESTS[gain.chest].name}</b>!{" "}
            <Link href="/play/shop">Open it in the shop →</Link>
          </span>
        </p>
      )}
    </div>
  );
}
