"use client";
// "+10 $TOPIA" / "You earned a Coral chest" on results screens, with a link to open it in the shop.
import Link from "next/link";
import { CHESTS, type TopiaGain } from "@/lib/topia";

export function TopiaLine({ gain }: { gain?: TopiaGain }) {
  if (!gain || (!gain.topia && !gain.chest)) return null;
  return (
    <div className="topia-line">
      {gain.topia > 0 && (
        <p>
          <span className="topia-coin" aria-hidden /> <b>+{gain.topia} $TOPIA</b>
        </p>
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
