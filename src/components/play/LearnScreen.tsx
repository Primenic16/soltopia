"use client";
// "What you'll learn": every world, mission and lesson in order, with your progress
// (done / current / locked, as on the world path). Locked lessons stay visible as titles.
// Titles come from the lesson content (src/lib/campaign/outline.ts), never a hand-copied list.
import Link from "next/link";
import type { CampaignIndex, MissionSummary } from "@/lib/campaign/types";
import type { Outline } from "@/lib/campaign/outline";
import { computeUnlocks } from "@/lib/campaign/unlocks";
import { mentorFor, type Mentor } from "@/content/mentors";
import { ArtSlot } from "@/components/ui";
import { Icon } from "@/components/ui/kit";
import { Hud, PlayShell } from "./PlayShell";
import { missionHref } from "./CampaignMap";

/** Each world's colour, from its mentor's bubble tone. */
const TONE: Record<Mentor["tone"], { bg: string; ink: string; soft: string }> = {
  boutique: { bg: "#ffd9ea", ink: "#b0306a", soft: "#fff1f7" },
  lifeguard: { bg: "#ffd8cc", ink: "#b2402a", soft: "#fff2ee" },
  fisher: { bg: "#cdeefe", ink: "#1f6f9a", soft: "#eef9ff" },
  blueprint: { bg: "#d9e2ff", ink: "#2f4fb0", soft: "#f0f3ff" },
  chess: { bg: "#f1dfd2", ink: "#8a2338", soft: "#fbf4ef" },
  neon: { bg: "#d6f8e6", ink: "#11845a", soft: "#effdf6" },
};
const FALLBACK = { bg: "#e9e2ff", ink: "#6a3fd6", soft: "#f6f3ff" };

export function LearnScreen({ campaign, outline }: { campaign: CampaignIndex; outline: Outline }) {
  const totalMissions = campaign.worlds.reduce((n, w) => n + w.missions.length + (w.mastery ? 1 : 0), 0);
  const totalLessons = Object.values(outline).reduce((n, t) => n + t.length, 0);
  return (
    <PlayShell tone="twilight" tab="adventure">
      {(p) => {
        const u = computeUnlocks(campaign, p);
        const cleared = Object.keys(p.missions).length;
        return (
          <>
            <Hud p={p} campaign={campaign} back={{ href: "/play", label: "Home" }} />
            <div className="toc">
              <p className="territory__eyebrow">Table of contents</p>
              <h1 className="territory__title">What you&apos;ll learn</h1>
              <ul className="toc__totals">
                <li><b>{campaign.worlds.length}</b><span>worlds</span></li>
                <li><b>{totalMissions}</b><span>missions</span></li>
                <li><b>{totalLessons}</b><span>lessons</span></li>
                <li><b>{cleared}</b><span>cleared</span></li>
              </ul>

              <ol className="toc__worlds">
                {campaign.worlds.map((w) => {
                  const mentor = mentorFor(w.id);
                  const t = mentor ? TONE[mentor.tone] : FALLBACK;
                  const state = u.worlds[w.id];
                  const all: MissionSummary[] = [...w.missions, ...(w.mastery ? [w.mastery] : [])];
                  const done = all.filter((m) => p.missions[m.id]).length;
                  return (
                    <li key={w.id} id={w.id} className="toc__world" style={{ "--w-bg": t.bg, "--w-ink": t.ink, "--w-soft": t.soft } as React.CSSProperties}>
                      <header className="toc__head">
                        {mentor && (
                          <span className="toc__mentor">
                            <ArtSlot id={mentor.face} decorative />
                          </span>
                        )}
                        <div>
                          <p className="toc__num">World {w.num}{mentor ? ` · with ${mentor.name}` : ""}</p>
                          <h2>{w.title}</h2>
                          <p className="toc__theme">{w.blurb}</p>
                        </div>
                        <span className="toc__count">
                          {state === "coming-soon" ? "Soon" : <><b>{done}</b>/{all.length}</>}
                        </span>
                      </header>
                      <ol className="toc__missions">
                        {all.map((m) => {
                          const ms = u.missions[m.id];
                          const isNow = u.next?.id === m.id;
                          const st = ms === "done" ? "done" : isNow ? "now" : ms === "open" ? "open" : "locked";
                          const label = m.kind === "mastery" ? "CoinGecko Challenge" : `Mission ${w.num}.${m.num}`;
                          const lessons = outline[m.id] ?? [];
                          return (
                            <li key={m.id} className={`toc__mission is-${st}`}>
                              <details open={isNow}>
                                <summary>
                                  <span className="toc__dot" aria-hidden>
                                    {st === "done" ? Icon.check : st === "locked" ? Icon.lock : null}
                                  </span>
                                  <span className="toc__mtext">
                                    <small>{label}{isNow ? " · up next" : ""}</small>
                                    <b>{m.title}</b>
                                  </span>
                                  <span className="toc__n">{m.kind === "mastery" ? `${m.questions} Qs` : lessons.length}</span>
                                </summary>
                                {m.kind === "mastery" ? (
                                  <p className="toc__test">A test of the whole world: {m.questions} questions{m.live > 0 ? ", some on live CoinGecko data" : ""}. Pass it to finish {w.title}.</p>
                                ) : (
                                  <ol className="toc__lessons">
                                    {lessons.map((title, i) => (
                                      <li key={i}>{title}</li>
                                    ))}
                                  </ol>
                                )}
                                {(st === "done" || st === "now" || st === "open") && (
                                  <Link className="toc__play" href={missionHref(w.id, m.id)}>
                                    {st === "done" ? "Play again" : "Play"} →
                                  </Link>
                                )}
                              </details>
                            </li>
                          );
                        })}
                      </ol>
                    </li>
                  );
                })}
              </ol>
            </div>
          </>
        );
      }}
    </PlayShell>
  );
}
