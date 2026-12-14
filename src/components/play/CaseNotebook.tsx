"use client";
// Sollie's case notebook (owner 2026-12-13, docs/STORY.md "Sollie, the detective dodo"): one page per villain, in
// mountain order. Each page shows the villain, "Caught" or "Still out there", the gold-mask clue from their lair once
// caught, and the True Story. The last page is "The Masked Council: ???" until you reach the summit. It doubles as the
// story-progress screen. Plain, short words (owner rule). Nothing here is market data.
import { useState } from "react";
import Link from "next/link";
import type { CampaignIndex } from "@/lib/campaign/types";
import { readTopia, type TopiaState } from "@/lib/topia";
import { LAIR_VILLAINS, villain, type Villain } from "@/content/villains";
import { MENTORS } from "@/content/mentors";
import { Hud, PlayShell } from "./PlayShell";
import { Silhouette, TrueStoryCard, VillainFigure, mountainHref, opener, villainStatus } from "./RugMountain";
import { GoldMask } from "./GoldMask";
import { CASE_NOTEBOOK } from "@/content/story";

const ORDER: Villain[] = [...LAIR_VILLAINS, villain("syndicate")!, villain("mastermind")!];

function where(v: Villain, k: number): string {
  if (v.kind === "lair") return `World ${k + 1} · ${MENTORS[v.world ?? ""]?.name ?? ""}'s world`;
  return v.kind === "gate" ? "The summit · fortress gate" : "The summit · top chamber";
}

function Page({ v, k, topia }: { v: Villain; k: number; topia: TopiaState }) {
  const status = villainStatus(topia, v);
  const caught = status === "caught";
  // The Masked Council stays a mystery until the summit opens (the Syndicate is caught).
  const hidden = v.kind === "boss" && status === "locked";
  return (
    <article className={`casebook__page is-${status}`} aria-labelledby={`case-${v.id}`}>
      <p className="casebook__where">
        Case {k + 1} of {ORDER.length} · {where(v, k)}
      </p>
      <div className="casebook__head">
        <div className="casebook__fig">{hidden ? <Silhouette label="Unknown" /> : <VillainFigure v={v} pose={caught ? "ko" : "idle"} />}</div>
        <div className="casebook__who">
          <h2 id={`case-${v.id}`}>{hidden ? "The Masked Council: ???" : v.name}</h2>
          {!hidden && <p className="casebook__title">{v.title}</p>}
          <span className={`casebook__stamp ${caught ? "is-caught" : "is-out"}`}>{caught ? "Caught" : "Still out there"}</span>
        </div>
      </div>

      {hidden ? (
        <p className="casebook__line">{CASE_NOTEBOOK.summitHint}</p>
      ) : caught ? (
        // Sollie's own note on the case (content/story.ts).
        <p className="casebook__line casebook__note">{CASE_NOTEBOOK.pages[v.id].note}</p>
      ) : (
        <dl className="casebook__facts">
          <dt>Their trick</dt>
          <dd>{v.trick}</dd>
          <dt>Their lair</dt>
          <dd>{v.lair}</dd>
        </dl>
      )}

      <p className={`casebook__clue${caught ? " is-found" : ""}`}>
        <GoldMask size={40} found={caught} />
        <span>
          {caught ? CASE_NOTEBOOK.pages[v.id].clue : "Clue: not found yet. Catch them to search the lair."}
        </span>
      </p>

      {caught && v.story && (
        <details className="casebook__story">
          <summary>Read the True Story</summary>
          <TrueStoryCard v={v} story={v.story} />
        </details>
      )}

      {!caught && (
        <p className="casebook__next">
          {status === "open" ? (
            <Link className="ui-btn ui-btn--sun" href={mountainHref(v.id)}>
              Go after {hidden ? "them" : v.name}
            </Link>
          ) : (
            <span>{opener(v)} to open this case.</span>
          )}
        </p>
      )}
    </article>
  );
}

export function CaseNotebook({ campaign }: { campaign: CampaignIndex }) {
  return (
    <PlayShell tone="day" tab="sollie">
      {(p) => <Book raw={p.topia} hud={<Hud p={p} campaign={campaign} back={{ href: "/play/sollie", label: "Back to Sollie" }} />} />}
    </PlayShell>
  );
}

function Book({ raw, hud }: { raw: unknown; hud: React.ReactNode }) {
  const topia = readTopia(raw);
  const caughtCount = ORDER.filter((v) => villainStatus(topia, v) === "caught").length;
  // Open on the first case that isn't closed yet.
  const firstOpen = Math.max(0, ORDER.findIndex((v) => villainStatus(topia, v) !== "caught"));
  const [k, setK] = useState(firstOpen);
  return (
    <>
      {hud}
      <section className="casebook" aria-label="Sollie's case notebook">
        <header className="casebook__cover">
          <p className="territory__eyebrow">Sollie&apos;s case notebook</p>
          <h1 className="territory__title">Who leaves the gold masks?</h1>
          <p className="casebook__cover-line">{CASE_NOTEBOOK.cover}</p>
          <p className="casebook__count">
            <GoldMask size={26} /> {caughtCount} of {ORDER.length} caught
          </p>
          {caughtCount === 0 && <p className="casebook__empty">Sollie: “{CASE_NOTEBOOK.empty}”</p>}
          <Link className="cast-link casebook__storylink" href="/play/story">
            New to the case? Read the story →
          </Link>
        </header>
        <div className="casebook__paper">
          <Page key={ORDER[k].id} v={ORDER[k]} k={k} topia={topia} />
        </div>
        <nav className="casebook__nav" aria-label="Pages">
          <button type="button" className="ui-btn ui-btn--ghost" disabled={k === 0} onClick={() => setK(k - 1)}>
            ← Back
          </button>
          <span className="casebook__dots">
            {ORDER.map((v, i) => (
              <button
                key={v.id}
                type="button"
                className={`${i === k ? "is-on" : ""} ${villainStatus(topia, v) === "caught" ? "is-caught" : ""}`}
                aria-label={`Case ${i + 1}`}
                aria-current={i === k ? "page" : undefined}
                onClick={() => setK(i)}
              />
            ))}
          </span>
          <button type="button" className="ui-btn ui-btn--ghost" disabled={k === ORDER.length - 1} onClick={() => setK(k + 1)}>
            Next →
          </button>
        </nav>
      </section>
    </>
  );
}
