"use client";
// The end of the game (owner, 2026-12-10): the rival brings you to the closed door they hinted at
// from chapter 5, it opens, and the one secret tip card rises out of the light. Shown once, after
// the final mission; the card is kept on the Daily Rival screen afterwards.
// Tip text is a content slot (secretTip.json): educational only, never a trade call.
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArtSlot, TactileButton } from "@/components/ui";
import { RIVALS, rivalReward, type RivalId } from "@/content/rivalFlirt";
import { play } from "@/lib/sound";

export function DoorScene({ rival, onDone }: { rival: RivalId; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const calm = useReducedMotion();
  const r = RIVALS[rival];
  const fade = calm ? { duration: 0.2 } : { duration: 0.9, ease: [0.22, 1, 0.36, 1] as const };
  return (
    <section className="door-scene" aria-label="The secret door">
      <div className="door-scene__rival">
        <ArtSlot id={`flat.${rival}.${r.doorOpen.art.replace(`${rival}_`, "")}`} alt={`${r.name}`} />
        <p className="react-bubble__say">
          <b>{r.name}:</b> {r.doorOpen.line}
        </p>
      </div>
      <div className="door-scene__door">
        <AnimatePresence initial={false}>
          {!open ? (
            <motion.div key="closed" className="door-scene__layer" exit={{ opacity: 0 }} transition={fade}>
              <ArtSlot id="flat.door.closed" alt="A carved purple door, closed" />
            </motion.div>
          ) : (
            <motion.div key="open" className="door-scene__layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade}>
              <ArtSlot id="flat.door.open" alt="The door, open, full of light" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {open && (
        <motion.article
          className="secret-tip"
          initial={calm ? { opacity: 0 } : { opacity: 0, y: 60, scale: 0.4, rotate: -8 }}
          animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
          transition={calm ? { duration: 0.2 } : { delay: 0.6, type: "spring", stiffness: 140, damping: 14 }}
        >
          <p className="secret-tip__eyebrow">Secret tip</p>
          <h2>{rivalReward.title}</h2>
          <p>{rivalReward.body}</p>
        </motion.article>
      )}
      {!open ? (
        <TactileButton
          big
          tone="mint"
          onClick={() => {
            setOpen(true);
            play("levelup");
          }}
        >
          Open the door
        </TactileButton>
      ) : (
        <TactileButton big tone="ghost" onClick={onDone}>
          Keep it
        </TactileButton>
      )}
    </section>
  );
}
