"use client";
// Arnold's two jobs outside the lessons:
// - ArnoldBillboard: a live price board (real CoinGecko data) with Arnold's
//   one-line reading of each coin. Meant for the home screen.
// - DeskScreen: Arnold's Desk, one real market story and one question a day.
// Real data only: if it doesn't load, we say so and never fill in numbers.
import { CoinOfShift } from "./CoinOfShift";
import { CoinGeckoCredit } from "./CoinGecko";
import { LiveSource } from "./LiveSource";
import { api } from "@/lib/api";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Mission, QuestionStep } from "@/lib/lesson/types";
import type { Score } from "@/lib/lesson/engine";
import type { Billboard } from "@/lib/market/billboard";
import type { CampaignIndex } from "@/lib/campaign/types";
import { effectiveRoast } from "@/lib/progression";
import { ARNOLD } from "@/content/arnold";
import { ArtSlot, TactileButton } from "@/components/ui";
import { Hud, PlayShell } from "./PlayShell";
import { ArnoldSays, MissionPlayer } from "./MissionPlayer";

type Load<T> = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: T };

function useLive<T>(url: string, refreshMs?: number) {
  const [load, setLoad] = useState<Load<T>>({ status: "loading" });
  const get = useCallback(async () => {
    try {
      const res = await fetch(api(url), { cache: "no-store" });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Live data unavailable");
      setLoad({ status: "ready", data: body as T });
    } catch (e) {
      setLoad((prev) => (prev.status === "ready" ? prev : { status: "error", message: e instanceof Error ? e.message : "Live data unavailable" }));
    }
  }, [url]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void get();
    if (!refreshMs) return;
    const t = setInterval(() => void get(), refreshMs);
    return () => clearInterval(t);
  }, [get, refreshMs]);
  return { load, retry: get };
}

// One shared billboard request for the whole page: the CoinGecko strip at the top of Home and
// Arnold's board below it read the same response, so Home costs one /api/billboard call, not two.
let shared: { at: number; p: Promise<Billboard> } | null = null;
function getBillboard(force = false): Promise<Billboard> {
  if (!force && shared && Date.now() - shared.at < 60_000) return shared.p;
  const p = fetch(api("/api/billboard"), { cache: "no-store" }).then(async (res) => {
    const body = await res.json();
    if (!res.ok) throw new Error(body?.error ?? "Live data unavailable");
    return body as Billboard;
  });
  shared = { at: Date.now(), p };
  p.catch(() => {
    if (shared?.p === p) shared = null;
  });
  return p;
}

/** Live billboard data (prices + the whole market), refreshed every 2 minutes, shared by every caller. */
export function useBillboard() {
  const [load, setLoad] = useState<Load<Billboard>>({ status: "loading" });
  const get = useCallback(async (force = false) => {
    try {
      setLoad({ status: "ready", data: await getBillboard(force) });
    } catch (e) {
      setLoad((prev) => (prev.status === "ready" ? prev : { status: "error", message: e instanceof Error ? e.message : "Live data unavailable" }));
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void get();
    const t = setInterval(() => void get(), 120_000);
    return () => clearInterval(t);
  }, [get]);
  return { load, retry: () => get(true) };
}

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

/** The island billboard: live prices, Arnold beside it, one line per coin in turn. */
export function ArnoldBillboard({ deskHref = "/play/desk" }: { deskHref?: string | null }) {
  const { load, retry } = useBillboard();
  const [i, setI] = useState(0);
  const n = load.status === "ready" ? load.data.items.length : 0;
  useEffect(() => {
    if (n < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 5000);
    return () => clearInterval(t);
  }, [n]);

  return (
    <section className="billboard" aria-label="Arnold's live price board">
      <div className="billboard__board">
        <p className="billboard__title">
          <span className="billboard__live" aria-hidden /> LIVE · Arnold&apos;s board
        </p>
        {load.status === "loading" && <p className="billboard__msg">Tuning in to the market…</p>}
        {load.status === "error" && (
          <p className="billboard__msg" role="alert">
            No signal from the market right now. Arnold never makes numbers up. <button onClick={() => void retry()}>Try again</button>
          </p>
        )}
        {load.status === "ready" && (
          <>
            <ul className="billboard__rows">
              {load.data.items.map((it, k) => (
                <li key={it.id} className={`billboard__row is-${it.dir}${k === i % n ? " is-on" : ""}`}>
                  <b>{it.symbol}</b>
                  <LiveSource endpoint="/coins/markets" fetchedAt={load.data.fetchedAt}>
                    <span>{it.price}</span>
                  </LiveSource>
                  <i>{it.change ?? "–"}</i>
                </li>
              ))}
            </ul>
            <CoinGeckoCredit live lead="Live from" extra={`updated ${timeOf(load.data.fetchedAt)}`} />
          </>
        )}
      </div>
      <div className="billboard__arnold">
        <ArtSlot id={ARNOLD.art} className="billboard__gecko" alt="Arnold the gecko" />
        <p className="billboard__bubble" aria-live="polite">
          <b>Arnold</b>
          {load.status === "ready" && n ? `${load.data.items[i % n].name}: ${load.data.items[i % n].line}` : "Real numbers only. I read them, I never guess them."}
        </p>
        {deskHref && (
          <Link className="ui-btn ui-btn--mint billboard__desk" href={deskHref}>
            Arnold&apos;s Desk: today&apos;s question
          </Link>
        )}
      </div>
    </section>
  );
}

type DeskData = { day: string; story: string; note: string; lesson: string; question: QuestionStep; fetchedAt: string };
type View = { kind: "lobby" } | { kind: "playing" } | { kind: "done"; score: Score };
const DONE_KEY = (day: string) => `soltopia.desk.${day}`;

/** Arnold's Desk: today's real story and one question. Same for everyone each UTC day. */
export function DeskScreen({ campaign }: { campaign: CampaignIndex }) {
  const { load, retry } = useLive<DeskData>("/api/desk");
  const [view, setView] = useState<View>({ kind: "lobby" });
  const [doneToday, setDoneToday] = useState<string | null>(null);
  const [coinPlaying, setCoinPlaying] = useState(false);
  useEffect(() => {
    if (load.status !== "ready") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDoneToday(localStorage.getItem(DONE_KEY(load.data.day)));
  }, [load]);

  return (
    <PlayShell tone={view.kind === "playing" ? "day" : "twilight"}>
      {(p) => {
        if (view.kind === "playing" && load.status === "ready") {
          const d = load.data;
          const mission: Mission = {
            id: `desk-${d.day}`, world: "desk", kind: "story", title: "Arnold's Desk", goal: "",
            steps: [
              { kind: "card", id: "desk-note", phase: "learn", title: "Today at Arnold's Desk", body: d.note, why: d.lesson, who: "arnold", say: "Fresh from the market. I checked the numbers." },
              d.question,
            ],
          };
          return (
            <MissionPlayer
              retry={false}
              exitLabel="Leave Arnold's Desk"
              mission={mission}
              roast={effectiveRoast(p.profile)}
              onExit={() => setView({ kind: "lobby" })}
              onDone={(score) => {
                localStorage.setItem(DONE_KEY(d.day), score.correct === score.total ? "right" : "tried");
                setDoneToday(score.correct === score.total ? "right" : "tried");
                setView({ kind: "done", score });
              }}
            />
          );
        }
        return (
          <>
            {!coinPlaying && <Hud p={p} campaign={campaign} />}
            <section className={coinPlaying ? "desk desk--playing" : "desk"}>
              {!coinPlaying && <p className="territory__eyebrow">Arnold&apos;s Desk</p>}
              {!coinPlaying && <h1 className="territory__title">Real coins, real stories</h1>}
              {!coinPlaying && <ArnoldBillboard deskHref={null} />}
              <CoinOfShift p={p} onPlaying={setCoinPlaying} />
              <div id="today" className="desk__today" hidden={coinPlaying}>
                <h2 className="desk__h">Today&apos;s market story</h2>
                {load.status === "loading" && <p>Arnold is reading today&apos;s market…</p>}
                {load.status === "error" && (
                  <div className="live-error" role="alert">
                    <p>{load.message} Arnold only uses real market data, so the Desk waits rather than making numbers up.</p>
                    <TactileButton onClick={() => void retry()}>Try again</TactileButton>
                  </div>
                )}
                {load.status === "ready" && (
                  <>
                    <ArnoldSays line={load.data.note} />
                    <LiveSource variant="chip" endpoint="/coins/markets" fetchedAt={load.data.fetchedAt} className="desk__live">
                      Live CoinGecko data
                    </LiveSource>
                    {view.kind === "done" ? (
                      <p className="desk__result">
                        <b>{view.score.correct === view.score.total ? "Nailed it." : "Not this time."}</b> Come back tomorrow for a new story.
                      </p>
                    ) : doneToday ? (
                      <p className="desk__result">You&apos;ve done today&apos;s Desk{doneToday === "right" ? " and got it right" : ""}. New story tomorrow.</p>
                    ) : (
                      <TactileButton big tone="mint" onClick={() => setView({ kind: "playing" })}>
                        Answer today&apos;s question
                      </TactileButton>
                    )}
                  </>
                )}
              </div>
              {!coinPlaying && (
                <Link className="ui-btn ui-btn--ghost desk__scan" href="/play/scanner" style={{ marginTop: 16, width: "100%" }}>
                  Check any token on Arnold&apos;s Big Screen
                </Link>
              )}
            </section>
          </>
        );
      }}
    </PlayShell>
  );
}
