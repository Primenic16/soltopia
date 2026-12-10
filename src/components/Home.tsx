"use client";
import { useEffect, useRef, useState } from "react";
import { LandScreen } from "./land/LandScreen";
import { IslandScreen } from "./land/IslandScreen";
import { LessonScreen } from "./LessonScreen";
import { MyAvatar, AvatarPicker } from "./Avatar";
import { Sheet, Speaker } from "./Sheet";
import { ALL_STEPS, LANDS, type LandId } from "@/data/curriculum";
import { CAST, castImg, type CastId } from "@/data/cast";
import type { SpotId } from "@/data/landArt";
import { progress as store, useProgress, currentStepIndex, type Progress } from "@/lib/progress";

const SPOT_TEXT: Record<SpotId, { who: CastId; title: string; text: string }> = {
  harbour: { who: "bandit", title: "The Harbour", text: "This is where the weekly league lives. I'm already collecting XP. Think you can pass me? Leagues open soon." },
  seaplane: { who: "ravi", title: "Market weather", text: "Every morning I read the market weather and fly in a lesson made from what moved yesterday. Plus gift drops. Coming soon." },
  surf: { who: "teo", title: "Live Rounds", text: "Practice coins on a live chart! Catch the wave, but set your stop first. Opens in the Pro tools land." },
  jetty: { who: "bruno", title: "Replay your trades", text: "Connect a wallet later and I'll put your past swaps on the real chart, like fishing stories. We look for the lesson, never blame." },
};

type Modal =
  | { kind: "welcome" }
  | { kind: "avatar" }
  | { kind: "teacher"; landIdx: number }
  | { kind: "spot"; id: SpotId }
  | { kind: "locked"; land?: LandId }
  | null;

type View = LandId | "island";

/** Where Sollie stands: index in ALL_STEPS (last step when everything is done) */
const sollieIdx = (p: Progress) => Math.min(currentStepIndex(p), ALL_STEPS.length - 1);
const landIdxOfStep = (i: number) => LANDS.findIndex((l) => l.id === ALL_STEPS[i].unit.landId);
const landDone = (p: Progress, id: LandId) => ALL_STEPS.filter((s) => s.unit.landId === id).every((s) => p.done.includes(s.id));

export function Home() {
  const p = useProgress();
  const [hydrated, setHydrated] = useState(false);
  const [lesson, setLesson] = useState<number | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [view, setView] = useState<View | null>(null);
  const [arriving, setArriving] = useState(false);
  const landAtOpen = useRef<number | null>(null);

  // Sollie's stop on screen. Held still while a lesson is open, then he moves on.
  const live = sollieIdx(p);
  const [shownIdx, setShownIdx] = useState(0);
  const curLandIdx = landIdxOfStep(shownIdx);
  const curLand = LANDS[curLandIdx];

  useEffect(() => setHydrated(true), []);
  useEffect(() => {
    if (!hydrated || view !== null) return;
    setShownIdx(live);
    setView(LANDS[landIdxOfStep(live)].id);
    if (!p.started) setModal({ kind: "welcome" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  // After a lesson: move Sollie; if the land is finished, fly to the island and lift the clouds.
  useEffect(() => {
    if (!hydrated || view === null || lesson !== null) return;
    if (live === shownIdx) return;
    const before = landAtOpen.current ?? landIdxOfStep(shownIdx);
    setShownIdx(live);
    const after = landIdxOfStep(live);
    if (after > before) {
      setView("island");
      setArriving(true);
      const t = setTimeout(() => {
        setArriving(false);
        setView(LANDS[after].id);
      }, 2600);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, live, lesson]);

  // A teacher says hello the first time you stand in their land.
  useEffect(() => {
    if (!p.started || modal || lesson !== null || view !== curLand.id) return;
    if (!p.met.includes(curLand.id)) setModal({ kind: "teacher", landIdx: curLandIdx });
  }, [p.started, p.met, modal, lesson, view, curLand.id, curLandIdx]);

  const doneSteps = ALL_STEPS.filter((st) => p.done.includes(st.id)).length;
  const curUnit = ALL_STEPS[shownIdx].unit;
  const viewLand = view && view !== "island" ? LANDS.find((l) => l.id === view)! : null;
  const doneLands = LANDS.filter((l) => landDone(p, l.id)).map((l) => l.id);

  const openStep = (i: number) => {
    landAtOpen.current = landIdxOfStep(live);
    setLesson(i);
  };
  const continueNow = () => {
    if (!p.started) return setModal({ kind: "welcome" });
    setView(curLand.id);
    openStep(shownIdx);
  };
  const goHome = () => setView(curLand.id);

  return (
    <div className="app">
      {/* left menu (desktop) */}
      <aside className="side side--left" aria-label="Menu">
        <Logo />
        <nav className="side__nav">
          <NavItem active icon="learn" label="Learn" />
          <NavItem icon="chart" label="Daily Chart" soon />
          <NavItem icon="league" label="Leagues" soon />
          <NavItem icon="profile" label="Profile" onClick={() => setModal({ kind: "avatar" })} />
        </nav>
        <button type="button" className="side__reset" onClick={() => confirm("Reset your progress on this device?") && (store.reset(), location.reload())}>
          Reset progress
        </button>
      </aside>

      <main className="center">
        <header className="topbar">
          <div className="topbar__logo">
            <Logo small />
          </div>
          <div className="chips">
            <Chip icon="climb" value={p.streak} label="day climb streak" tone="sun" />
            <Chip icon="spark" value={p.xp} label="XP" tone="sky" />
            <Chip icon="shield" value={5} label="shields" tone="purple" />
            <button type="button" className="me-btn" onClick={() => setModal({ kind: "avatar" })} aria-label="Change your picture">
              <MyAvatar size={38} />
            </button>
          </div>
        </header>

        {viewLand ? (
          <button type="button" className="landbar" onClick={() => setView("island")} aria-label={`${viewLand.place}. Open the island map`}>
            <img src={castImg(viewLand.teacher)} alt="" />
            <div>
              <span>
                Land {viewLand.num} · {viewLand.topic}
              </span>
              <b>{viewLand.place}</b>
            </div>
            <MapIcon />
          </button>
        ) : (
          view === "island" && (
            <div className="landbar landbar--island">
              <img src={castImg("sollie")} alt="" />
              <div>
                <span>Soltopia island</span>
                <b>{arriving ? `On to ${curLand.place}!` : "Pick a land"}</b>
              </div>
            </div>
          )
        )}

        <div className="map-wrap">
          {!hydrated || view === null ? (
            <div className="map-loading">Loading the island…</div>
          ) : view === "island" ? (
            <IslandScreen
              reached={curLandIdx}
              doneLands={doneLands}
              arriving={arriving}
              onOpen={(id) => setView(id)}
              onLocked={(id) => setModal({ kind: "locked", land: id })}
            />
          ) : (
            <LandScreen
              key={view}
              land={viewLand!}
              progress={p}
              sollieIdx={landIdxOfStep(shownIdx) === LANDS.indexOf(viewLand!) ? shownIdx : -1}
              onOpenStep={openStep}
              onLocked={() => setModal({ kind: "locked" })}
              onSpot={(id) => setModal({ kind: "spot", id })}
              onTeacher={() => setModal({ kind: "teacher", landIdx: LANDS.indexOf(viewLand!) })}
              onIsland={() => setView("island")}
            />
          )}
        </div>

        <div className="map-tools">
          {view !== "island" ? (
            <button type="button" className="tool-btn tool-btn--map" onClick={() => setView("island")} aria-label="Island map">
              <MapIcon />
            </button>
          ) : null}
          <button type="button" className="fab" onClick={goHome} aria-label="Back to Sollie">
            <img src={castImg("sollie")} alt="" />
          </button>
        </div>

        <nav className="tabs" aria-label="Tabs">
          <NavItem active icon="learn" label="Learn" />
          <NavItem icon="chart" label="Daily Chart" soon />
          <NavItem icon="league" label="Leagues" soon />
          <NavItem icon="profile" label="Profile" onClick={() => setModal({ kind: "avatar" })} />
        </nav>
      </main>

      {/* right panel (desktop) */}
      <aside className="side side--right" aria-label="Your climb">
        <section className="card">
          <h2>Your climb</h2>
          {p.started ? (
            <>
              <p className="card__muted">
                {curLand.place} · {curLand.topic}
              </p>
              <p className="card__big">{curUnit.title}</p>
            </>
          ) : (
            <p className="card__muted">Start on the beach with Sollie.</p>
          )}
          <div className="meter" aria-label={`${doneSteps} of ${ALL_STEPS.length} lessons done`}>
            <div style={{ width: `${(doneSteps / ALL_STEPS.length) * 100}%` }} />
          </div>
          <p className="card__muted">
            {doneSteps} of {ALL_STEPS.length} lessons
          </p>
          <button type="button" className="btn btn--primary" onClick={continueNow}>
            {p.started ? "Continue" : "Start"}
          </button>
        </section>
        <section className="card card--row">
          <img src={castImg("ravi")} alt="" />
          <div>
            <h2>Market weather</h2>
            <p className="card__muted">A daily lesson from what moved. Soon.</p>
          </div>
        </section>
        <section className="card card--row">
          <img src={castImg("bandit")} alt="" />
          <div>
            <h2>Weekly league</h2>
            <p className="card__muted">Race Bandit at the Harbour. Soon.</p>
          </div>
        </section>
      </aside>

      {lesson !== null && <LessonScreen stepIndex={lesson} progress={p} onClose={() => setLesson(null)} />}

      {modal?.kind === "avatar" && (
        <Sheet label="Your picture" onClose={() => setModal(null)}>
          <AvatarPicker onDone={() => setModal(null)} />
        </Sheet>
      )}

      {modal?.kind === "welcome" && (
        <Sheet label="Welcome" onClose={() => setModal(null)}>
          <Speaker img={castImg("sollie")} name="Sollie">
            Hi, I&apos;m Sollie! Dodos can&apos;t fly, so I climb. Let&apos;s climb Soltopia together, one short lesson at a time, from this
            beach to the Crater Lab at the top.
          </Speaker>
          <button
            type="button"
            className="btn btn--primary btn--big"
            onClick={() => {
              store.start();
              setModal(null);
            }}
            autoFocus
          >
            Let&apos;s climb!
          </button>
        </Sheet>
      )}

      {modal?.kind === "teacher" && (
        <Sheet
          label={`Meet ${CAST[LANDS[modal.landIdx].teacher].name}`}
          onClose={() => {
            store.meet(LANDS[modal.landIdx].id);
            setModal(null);
          }}
        >
          <p className="sheet__eyebrow">
            Land {LANDS[modal.landIdx].num} · {LANDS[modal.landIdx].topic}
          </p>
          <h2 className="sheet__title">{LANDS[modal.landIdx].place}</h2>
          <Speaker img={castImg(LANDS[modal.landIdx].teacher)} name={CAST[LANDS[modal.landIdx].teacher].name}>
            {LANDS[modal.landIdx].welcome}
          </Speaker>
          <button
            type="button"
            className="btn btn--primary btn--big"
            onClick={() => {
              store.meet(LANDS[modal.landIdx].id);
              setModal(null);
            }}
            autoFocus
          >
            Let&apos;s go
          </button>
        </Sheet>
      )}

      {modal?.kind === "spot" && (
        <Sheet label={SPOT_TEXT[modal.id].title} onClose={() => setModal(null)}>
          <h2 className="sheet__title">{SPOT_TEXT[modal.id].title}</h2>
          <Speaker img={castImg(SPOT_TEXT[modal.id].who)} name={CAST[SPOT_TEXT[modal.id].who].name}>
            {SPOT_TEXT[modal.id].text}
          </Speaker>
          <button type="button" className="btn btn--ghost btn--big" onClick={() => setModal(null)} autoFocus>
            OK
          </button>
        </Sheet>
      )}

      {modal?.kind === "locked" && (
        <Sheet label="Locked" onClose={() => setModal(null)}>
          <Speaker img={castImg("sollie")} name="Sollie">
            {modal.land
              ? `Clouds still cover ${LANDS.find((l) => l.id === modal.land)!.place}. Finish ${curLand.place} first and they will lift.`
              : "Not yet! Finish the stops before this one first. One step at a time."}
          </Speaker>
          <button type="button" className="btn btn--ghost btn--big" onClick={() => setModal(null)} autoFocus>
            OK
          </button>
        </Sheet>
      )}
    </div>
  );
}

function MapIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden className="map-icon">
      <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}

function Logo({ small }: { small?: boolean }) {
  return (
    <div className={`logo ${small ? "logo--small" : ""}`}>
      <img src={castImg("sollie")} alt="" />
      <span>
        Sol<em>topia</em>
      </span>
    </div>
  );
}

function NavItem({ icon, label, active, soon, onClick }: { icon: IconName; label: string; active?: boolean; soon?: boolean; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`nav-item ${active ? "is-active" : ""}`} aria-current={active ? "page" : undefined} disabled={soon} title={soon ? `${label}: coming soon` : label}>
      <Icon name={icon} />
      <span>{label}</span>
    </button>
  );
}

function Chip({ icon, value, label, tone }: { icon: IconName; value: number; label: string; tone: string }) {
  return (
    <span className={`chip chip--${tone}`} title={`${value} ${label}`} aria-label={`${value} ${label}`}>
      <Icon name={icon} />
      <b>{value}</b>
    </span>
  );
}

type IconName = "learn" | "chart" | "league" | "profile" | "climb" | "spark" | "shield";
function Icon({ name }: { name: IconName }) {
  const s = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const paths: Record<IconName, React.ReactNode> = {
    learn: <path {...s} d="M4 20V10l8-6 8 6v10h-5v-6H9v6z" />,
    chart: (
      <g {...s}>
        <path d="M7 4v16M17 4v16" />
        <rect x="5" y="8" width="4" height="7" rx="1" />
        <rect x="15" y="6" width="4" height="9" rx="1" />
      </g>
    ),
    league: <path {...s} d="M7 4h10v5a5 5 0 01-10 0zM7 6H4v2a3 3 0 003 3M17 6h3v2a3 3 0 01-3 3M12 14v4M8 20h8" />,
    profile: (
      <g {...s}>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
      </g>
    ),
    climb: <path d="M2 20L9 8l4 6 3-4 6 10z" fill="currentColor" stroke="#2B1A3D" strokeWidth="1.8" strokeLinejoin="round" />,
    spark: <path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z" fill="currentColor" stroke="#2B1A3D" strokeWidth="1.8" strokeLinejoin="round" />,
    shield: <path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" fill="currentColor" stroke="#2B1A3D" strokeWidth="1.8" strokeLinejoin="round" />,
  };
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
      {paths[name]}
    </svg>
  );
}
