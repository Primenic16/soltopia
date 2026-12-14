"use client";
// Arena (owner 2026-12-13): timed quiz battles. Step 1: mentor fights (bots), one per world, open once
// the world is unlocked. Questions keep coming until one side is at 0 HP, 10 s each; a right answer scores more the faster it comes.
// Player-vs-player needs X sign-in and Supabase (step 2 and 3, see notes ARENA_PLAN.md).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CampaignIndex } from "@/lib/campaign/types";
import type { ChoiceStep } from "@/lib/lesson/types";
import { computeUnlocks } from "@/lib/campaign/unlocks";
import { progression, rivalDay, useProgression } from "@/lib/progressionStore";
import Link from "next/link";
import { readTopia } from "@/lib/topia";
import { ARENA, ARENA_MENTORS, ISLANDER_BOT, VILLAIN_HP, arenaMentor, villainBot, villainOpen, villainsBeaten, battlePose, botAnswer, islanderAnswers, poseArt, type BattlePose, exchange, hpLeft, outcomeOf, readArena, seeded, type ArenaAward, type ArenaMentor, type Gear, type ArenaOutcome } from "@/lib/arena";
import { hintCard, powerCoinFor } from "@/lib/arenaPowers";
import { powerOf, type PowerCard } from "@/content/powers";
import { PLAYERS, charArt, charPrice, ownsChar, playerChar, type PlayerChar } from "@/content/players";
import { fetchPower, PowerCardView } from "./PowerCardView";
import { milestoneFacts } from "./CharacterPicker";
import { MENTORS } from "@/content/mentors";
import { ArtSlot, TactileButton, Tape, VolumeControl } from "@/components/ui";
import { Highlight, NextArrow } from "@/components/ui/kit";
import { MyAvatar } from "@/components/Avatar";
import { PlayerFigure } from "@/components/PlayerFigure";
import { CAST_READY, CHAR_RATIO, charBackArt, charHp, charOf } from "@/content/players";
import { lookOf, type PlayerLook } from "@/content/playerLook";
import { asset } from "@/content/assets";
import { Hud, PlayShell } from "./PlayShell";
import { ShareOnX } from "./ShareOnX";
import { celebrate } from "./MomentCard";
import { arenaMoment, type Moment } from "@/lib/moments";
import { MENTOR_STORY, VILLAIN_LINES } from "@/content/story";
import { MENTOR_SENDOFF, LAIR_VILLAINS, villain, villainOfWorld, lairArt, LAIRS_READY, HEAD_CROP, villainArt, VILLAIN_ART_READY, type Villain, type VillainId } from "@/content/villains";
import { MountainList, TrueStoryCard, VillainFigure } from "./RugMountain";
import { api } from "@/lib/api";
import { VisualView } from "@/components/chart/Visuals";
import { boosted, strengthOf, strengthPct, type Strength } from "@/content/charCoins";
import { sfx } from "@/lib/synth";
import { RIVALS, rivalFor } from "@/content/rivalFlirt";
import { GoldMask } from "./GoldMask";
import { FIGHT_TRACKS, setTrack } from "@/lib/music";
import { activate, blockedReason, clockMs, clueFor, instantHeal, moveOf, resolve, wrongToRemove, type Active, type MoveKind } from "@/lib/battleMoves";
import { CoinBadge, useCoinWeek } from "./CoinStrength";

type Turn = { you: { choice: string | null; ms: number; pts: number; heal?: number }; them: { correct: boolean; ms: number; pts: number; heal?: number } };
type View =
  | { kind: "hub" }
  | { kind: "mentors" }
  | { kind: "islanders" }
  | { kind: "mountain" }
  | { kind: "loading"; world: string; foe?: string; villain?: VillainId }
  | { kind: "error"; world: string; foe?: string; villain?: VillainId; message: string }
  | { kind: "match"; world: string; foe?: string; villain?: VillainId; seed: string; questions: ChoiceStep[] }
  | { kind: "result"; world: string; foe?: string; villain?: VillainId; questions: ChoiceStep[]; turns: Turn[]; outcome: ArenaOutcome; award: ArenaAward; myMax: number; foeMax: number };

/** A villain fight runs on its world's lessons; the fortress fights (Syndicate, Masked Council) mix every world. */
/** The share card for an Arena win: who you beat, with their existing art (lib/moments.ts). */
function winMoment(world: string, foe?: string, vil?: VillainId): Moment | null {
  const v = villain(vil);
  if (v) return arenaMoment({ key: `villain:${v.id}`, name: v.name, art: VILLAIN_ART_READY[v.id]?.includes("ready") ? { src: villainArt(v.id, "ready") } : { slot: "sollie.levelup" } });
  const c = playerChar(foe);
  if (c) return arenaMoment({ key: `islander:${c.id}`, name: c.name, art: { src: charArt(c) } });
  const m = MENTORS[world];
  return m ? arenaMoment({ key: `mentor:${world}`, name: m.name, art: { slot: m.moods?.proud ?? m.art } }) : null;
}

const villainWorld = (v: Villain) => v.world ?? ARENA_MENTORS[ARENA_MENTORS.length - 1].world;
const foeMaxOf = (v?: Villain) => (v ? VILLAIN_HP[v.kind] : ARENA.hp);
/** Where Forfeit and "back" go after a fight. */
const backTo = (v: { foe?: string; villain?: VillainId }): View => ({ kind: v.villain ? "mountain" : v.foe ? "islanders" : "mentors" });

const total = (turns: Turn[], who: "you" | "them") => turns.reduce((a, t) => a + t[who].pts, 0);
/** HP a side has lost so far: damage taken, less what it healed (battle moves). */
const lost = (turns: Turn[], side: "you" | "them") => total(turns, side === "you" ? "them" : "you") - turns.reduce((a, t) => a + (t[side].heal ?? 0), 0);

export function ArenaScreen({ campaign }: { campaign: CampaignIndex }) {
  const [view, setView] = useState<View>({ kind: "hub" });
  // Character coins (content/charCoins.ts): your character's and an islander's HP and attack follow their coin's week.
  const week = useCoinWeek();
  // /play/arena?mode=mentors opens straight on the mentor list (the lesson-complete screen links here).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const mode = q.get("mode");
    if (mode === "mentors" || mode === "islanders" || mode === "mountain") setView({ kind: mode });
    // ?mode=mountain&foe=<villain> (from the Map's Rug Mountain): straight into that fight, if it's open.
    const v = mode === "mountain" ? villain(q.get("foe")) : undefined;
    if (v && villainOpen(readTopia(progression.get().topia), v.id)) start(villainWorld(v), undefined, v.id);
    // ?mode=islanders&foe=<id> (from a character's sheet): straight into that fight, on your furthest world's lessons.
    const foe = playerChar(q.get("foe"));
    if (mode === "islanders" && foe) start(islanderWorld(campaign, computeUnlocks(campaign, progression.get())), foe.id);
    // Runs once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** A mentor fight in `world`, or an islander fight (`foe` = character id) on `world`'s lessons. */
  async function start(world: string, foe?: string, vil?: VillainId) {
    const seed = `${Date.now().toString(36)}`;
    setView({ kind: "loading", world, foe, villain: vil });
    try {
      const res = await fetch(api(`/api/arena?${vil ? `villain=${vil}` : `world=${world}`}&seed=${seed}`));
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "The fight didn't load.");
      setView({ kind: "match", world, foe, villain: vil, seed, questions: body.questions });
    } catch (e) {
      setView({ kind: "error", world, foe, villain: vil, message: e instanceof Error ? e.message : "The fight didn't load." });
    }
  }
  const fightVillain = (id: VillainId) => start(villainWorld(villain(id)!), undefined, id);

  return (
    <PlayShell tone="twilight" tab={view.kind === "match" ? undefined : "arena"} calm={view.kind === "match"}>
      {(p) => {
        // Your starting HP follows your character's tier; the mentors start on ARENA.hp.
        const myMax = CAST_READY ? charHp(charOf(lookOf(p.profile))) : ARENA.hp;
        const now = new Date();
        if (view.kind === "match")
          return (
            <Match
              key={view.seed}
              mentor={view.foe || view.villain ? undefined : arenaMentor(view.world)}
              islander={playerChar(view.foe)}
              villain={villain(view.villain)}
              questions={view.questions}
              seed={view.seed}
              name={p.profile.name ?? "You"}
              look={lookOf(p.profile)}
              myMax={myMax}
              myStrength={CAST_READY ? strengthOf(charOf(lookOf(p.profile)).id, week ?? null, now) : strengthOf(null, null, now)}
              foeStrength={strengthOf(view.foe, week ?? null, now)}
              worldTitle={view.villain === "syndicate" || view.villain === "mastermind" ? "Every world" : (campaign.worlds.find((w) => w.id === view.world)?.title ?? "")}
              onQuit={() => setView(backTo(view))}
              onDone={(turns, { myMax, foeMax }) => {
                // Most HP left wins (a knockout leaves the loser on 0). Both maxes include coin strength.
                const outcome = outcomeOf(hpLeft(lost(turns, "you"), myMax), hpLeft(lost(turns, "them"), foeMax));
                const before = progression.get();
                const award = view.villain ? progression.arenaVillain(view.villain, outcome) : view.foe ? progression.arenaIslander(outcome) : progression.arenaFight(view.world, outcome);
                setView({ kind: "result", world: view.world, foe: view.foe, villain: view.villain, questions: view.questions, turns, outcome, award, myMax, foeMax });
                // A first win against this opponent pops a share card (once per opponent), plus anything it unlocked.
                const win = outcome === "win" ? winMoment(view.world, view.foe, view.villain) : null;
                celebrate(before, campaign, win ? [win] : []);
              }}
            />
          );
        const t = readTopia(p.topia);
        const a = readArena(t);
        const unlocks = computeUnlocks(campaign, p);
        return (
          <>
            <Hud p={p} campaign={campaign} back={view.kind === "hub" ? undefined : { href: "/play/arena", label: "Arena" }} />
            <section className="arena">
              {view.kind === "hub" && (
                <>
                  <p className="territory__eyebrow">Arena</p>
                  <h1 className="territory__title">
                    Quiz <Highlight>battles</Highlight>
                  </h1>
                  <p className="arena__lede">
                    Questions keep coming until someone&apos;s HP hits 0. {ARENA.secondsPerQuestion} seconds each, and a right answer hits harder the faster you give it.
                  </p>
                  <div className="arena__modes">
                    <button type="button" className="arena__mode arena__mode--mentor" onClick={() => setView({ kind: "mentors" })}>
                      <b>Fight a mentor</b>
                      <span>Beat each world&apos;s mentor for $TOPIA and gear that boosts your earnings.</span>
                      <ModeArt srcs={["/art/flat/mentors/ellie/hello.webp", "/art/flat/mentors/ali/hello.webp"]} />
                    </button>
                    <button type="button" className="arena__mode arena__mode--mountain" onClick={() => setView({ kind: "mountain" })}>
                      <b>Rug Mountain</b>
                      <span>
                        {villainsBeaten(t).includes("syndicate")
                          ? "The raiders are gone. A hooded figure waits in the Arena…"
                          : `Catch the raiders in their lairs. ${LAIR_VILLAINS.filter((v) => villainsBeaten(t).includes(v.id)).length} of ${LAIR_VILLAINS.length} caught.`}
                      </span>
                      <span className="arena__mode-art" aria-hidden>
                        {villain("rug-rascal") && <VillainFigure v={villain("rug-rascal")!} className="arena__mode-fig" />}
                      </span>
                    </button>
                    <button type="button" className="arena__mode arena__mode--islanders" onClick={() => setView({ kind: "islanders" })}>
                      <b>Islanders</b>
                      <span>Fight the other characters as bots, superpowers and all. Try anyone before you unlock them.</span>
                      <ModeArt srcs={PLAYERS.slice(2, 4).map(charArt)} />
                    </button>
                    {/* The Daily Rival lives in the Arena now (owner 2026-12-13); the red dot says today's is unplayed. */}
                    <Link href="/play/rival" className="arena__mode arena__mode--rival">
                      <b>
                        Daily Rival {!p.rival[rivalDay()] && <span className="arena__dot" aria-label="Today's challenge is waiting" />}
                      </b>
                      <span>{p.rival[rivalDay()] ? "Played today. A new one comes tomorrow." : "Who's the better raider-hunter today? One try a day."}</span>
                      <ModeArt srcs={[`/art/flat/rivals/${rivalFor(p.profile.gender, p.profile.rival)}/hello.webp`]} />
                    </Link>
                    <div className="arena__mode arena__mode--pvp" aria-disabled>
                      <b>Find a player</b>
                      <span>Battle real players. Coming soon: it needs sign-in with X.</span>
                      <ModeArt srcs={["/art/flat/players/00_alex.webp", "/art/flat/players/00_sam.webp"]} />
                    </div>
                  </div>
                  <div className="arena__record">
                    <span>
                      <b>{a.wins}</b> won
                    </span>
                    <span>
                      <b>{a.losses}</b> lost
                    </span>
                    <span>
                      <b>{a.draws}</b> drawn
                    </span>
                  </div>
                  <GearRack owned={t.owned} equipped={a.gear} />
                </>
              )}
              {view.kind === "mentors" && (
                <>
                  <p className="territory__eyebrow">Arena · Mentors</p>
                  <h1 className="territory__title">
                    Pick your <Highlight>opponent</Highlight>
                  </h1>
                  <ul className="arena__mentors">
                    {ARENA_MENTORS.map((m, i) => {
                      const who = MENTORS[m.world];
                      const w = campaign.worlds.find((x) => x.id === m.world);
                      const state = unlocks.worlds[m.world];
                      const open = state === "open" || state === "complete";
                      const beaten = t.owned.includes(m.gear.id);
                      return (
                        <li key={m.world} className={`arena__foe ${open ? "" : "is-locked"}`}>
                          {who && <ArtSlot id={who.face} className="arena__face" alt={who.name} />}
                          <GearIcon gear={m.gear} />
                          <div className="arena__foe-text">
                            <b>{who?.name ?? m.world}</b>
                            <span>
                              World {i + 1}: {w?.title}
                            </span>
                            <span className="arena__prize">{!open ? "Unlock this world to fight" : beaten ? `Beaten · rematch win +${ARENA.rematchWin} $TOPIA` : `First win: +${ARENA.firstWin} $TOPIA and ${m.gear.name}`}</span>
                          </div>
                          {open && (
                            <TactileButton onClick={() => start(m.world)}>
                              {beaten ? "Rematch" : "Fight"}
                            </TactileButton>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
              {view.kind === "islanders" && (
                <>
                  <p className="territory__eyebrow">Arena · Islanders</p>
                  <h1 className="territory__title">
                    Pick an <Highlight>islander</Highlight>
                  </h1>
                  <p className="arena__lede">
                    Same rules as a mentor fight. Each islander fires their CoinGecko superpower once a match. A win pays {ARENA.rematchWin} $TOPIA, up to {ARENA.rematchPaidPerDay} paid wins a day across the Arena.
                  </p>
                  <ul className="arena__islanders">
                    {PLAYERS.map((c) => {
                      const pw = powerOf(c.id);
                      const has = ownsChar(t.owned, c, milestoneFacts(campaign, p));
                      return (
                        <li key={c.id}>
                          <button type="button" className={`islander${has ? "" : " is-locked"}`} onClick={() => start(islanderWorld(campaign, unlocks), c.id)} aria-label={`Fight ${c.name}${pw ? `, power ${pw.name}` : ""}`}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={charArt(c)} alt="" loading="lazy" />
                            <span className="islander__badge">{has ? (c.tier === 0 ? "Starter" : c.earned ? "Earned" : "Unlocked") : <>
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img className="islander__lock" src="/art/flat/ui/lock.webp" alt="Locked" /> {c.earned ? "Earned later" : `Tier ${c.tier}`}
                                </>}</span>
                            <b>{c.name}</b>
                            <span className="islander__power">
                              {pw ? pw.name : "No power"}
                              {moveOf(c.id) && <small> · {moveOf(c.id)!.short}</small>}
                              {moveOf(c.id)?.healer && <span className="healer-tag">Healer</span>}
                            </span>
                            <span className="islander__coin">
                              <CoinBadge s={strengthOf(c.id, week ?? null, new Date())} /> {strengthOf(c.id, week ?? null, new Date()).state === "live" ? strengthPct(strengthOf(c.id, week ?? null, new Date())) : null}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
              {view.kind === "mountain" && (
                <>
                  <p className="territory__eyebrow">Arena · Rug Mountain</p>
                  <h1 className="territory__title">
                    Catch the <Highlight>raiders</Highlight>
                  </h1>
                  <p className="arena__lede">Raiders wrecked the mentors&apos; homes and rugged the islanders. Beat a world&apos;s mentor to open their villain&apos;s lair. Catch all six to reach the summit.</p>
                  <Link className="casebook-link" href="/play/case">
                    <GoldMask size={34} />
                    <span>
                      <b>Sollie&apos;s case notebook</b>
                      <small>A page for every raider. Who leaves the gold masks?</small>
                    </span>
                  </Link>
                  <MountainList topia={t} onFight={fightVillain} />
                </>
              )}
              {view.kind === "loading" && <p className="arena__lede">Getting the questions ready…</p>}
              {view.kind === "error" && (
                <>
                  <p className="arena__lede">{view.message}</p>
                  <TactileButton onClick={() => start(view.world, view.foe, view.villain)}>Try again</TactileButton>
                </>
              )}
              {view.kind === "result" && <Result view={view} onAgain={() => start(view.world, view.foe, view.villain)} onBack={() => setView(backTo(view))} onVillain={fightVillain} />}
            </section>
          </>
        );
      }}
    </PlayShell>
  );
}

/** Islander fights use the lessons of the furthest world you've opened. */
function islanderWorld(campaign: CampaignIndex, u: ReturnType<typeof computeUnlocks>): string {
  const open = campaign.worlds.filter((w) => u.worlds[w.id] === "open" || u.worlds[w.id] === "complete");
  return (open[open.length - 1] ?? campaign.worlds[0]).id;
}

/** An islander on the red ring: front art. No battle poses yet, so the stage animates it (shake and flash on a hit,
 *  fade and drop on a knockout, a small bounce on a cheer). No art is generated or edited. */
function IslanderSprite({ c, pose }: { c: PlayerChar; pose: BattlePose }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={charArt(c)} alt={c.name} className="ui-art battle__mentor battle__islander" data-pose={pose} draggable={false} />;
}

/** Gear icon on a tinted tile, so the cream knight and the white cord read on light cards (QC 2026-12-13). */
function GearIcon({ gear, big }: { gear: Gear; big?: boolean }) {
  return (
    <span className={`gear-icon ${big ? "gear-icon--big" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={gear.icon} alt="" draggable={false} />
    </span>
  );
}

function GearRack({ owned, equipped }: { owned: string[]; equipped: string[] }) {
  const mine = ARENA_MENTORS.filter((m) => owned.includes(m.gear.id));
  return (
    <section className="arena__gear" aria-labelledby="gear-h">
      <h2 id="gear-h" className="shop__h">
        Your gear
      </h2>
      {mine.length === 0 ? (
        <p className="arena__note">Beat a mentor to win their gear. Wear up to 2 pieces; each boosts the $TOPIA you earn from its world's lessons.</p>
      ) : (
        <ul>
          {mine.map((m) => (
            <li key={m.gear.id}>
              <GearIcon gear={m.gear} />
              <span>
                <b>{m.gear.name}</b> {m.gear.what}
              </span>
              <button type="button" className={`arena__equip ${equipped.includes(m.gear.id) ? "is-on" : ""}`} aria-pressed={equipped.includes(m.gear.id)} onClick={() => progression.toggleGear(m.gear.id)}>
                {equipped.includes(m.gear.id) ? "Wearing" : "Wear"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const LIMIT = ARENA.secondsPerQuestion * 1000;
/** The arena scene, ring-free floor (creator-heads 4df966a3, 4K master, image QC pass). arena.webp has the rings painted in. */
const ARENA_SCENE = "/art/flat/arena/arena_norings.webp";

/** The mentor on the stage: the reaction pose when it has passed QC, else the full-body art. */
function MentorSprite({ art, pose, alt }: { art: string; pose: BattlePose; alt: string }) {
  const file = poseArt(art.split(".")[1], pose);
  if (!file) return <ArtSlot id={art} className="battle__mentor" alt={alt} />;
  // Same height and feet line as full.webp; some poses are wider. The stage pins them bottom-centre and the width follows the image.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={file} alt={alt} className="ui-art battle__mentor" data-pose={pose} />;
}

/** You in the battle: seen from behind when your character's back view has passed QC, else the front view. */
function PlayerBack({ look }: { look: PlayerLook }) {
  const c = charOf(look);
  const back = CAST_READY ? charBackArt(c) : null;
  if (!back) return <PlayerFigure look={look} className="battle__me" />;
  return (
    <div className="battle__me" style={{ aspectRatio: CHAR_RATIO }} role="img" aria-label={`You, ${c.name}, seen from behind`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={back} alt="" draggable={false} style={{ width: "100%", height: "100%", objectFit: "contain", objectPosition: "bottom" }} />
    </div>
  );
}

type Fx = { toThem: number; toYou: number } | null;

/** One mentor battle (owner 2026-12-13: "Pokémon-style", layout ref docs/refs/arena_battle_layout_ref.jpg,
 *  copied for layout only). HP bars face each other; your right answer is a hit on the mentor (faster =
 *  harder), theirs is a hit on you. No question cap: questions keep coming (repeating if the set runs out) until
 *  one side is at 0 HP. */
function Match({ mentor, islander, villain: vil, questions, seed, name, look, myMax: myBase, myStrength, foeStrength, worldTitle, onQuit, onDone }: { mentor?: ArenaMentor; islander?: PlayerChar; villain?: Villain; questions: ChoiceStep[]; seed: string; name: string; look: PlayerLook; myMax: number; myStrength: Strength; foeStrength: Strength; worldTitle: string; onQuit: () => void; onDone: (turns: Turn[], maxes: { myMax: number; foeMax: number }) => void }) {
  // Fight music while the fight runs, a different song per mentor, villain and boss; back to the island after.
  const song = vil ? FIGHT_TRACKS.villain[vil.id] : mentor ? FIGHT_TRACKS.mentor[mentor.world as keyof typeof FIGHT_TRACKS.mentor] ?? FIGHT_TRACKS.islander : FIGHT_TRACKS.islander;
  useEffect(() => {
    setTrack(song);
    return () => setTrack("island");
  }, [song]);
  // Coin strength is read once, when the fight starts, and holds for the whole fight.
  const [st] = useState(() => ({ me: myStrength, foe: foeStrength }));
  const myMax = boosted(myBase, st.me);
  const who = mentor ? MENTORS[mentor.world] : undefined;
  const foe = vil?.name ?? islander?.name ?? who?.name ?? "Mentor";
  // Villains have more HP than mentors (lib/arena.ts VILLAIN_HP).
  const foeMax = boosted(foeMaxOf(vil), st.foe);
  // The islander's superpower: its battle move (lib/battleMoves.ts), used once a match from its power turn on.
  const foePower = islander ? powerOf(islander.id) : undefined;
  const foeMove = islander ? moveOf(islander.id) : undefined;
  const bot = useMemo(() => {
    if (islander) return islanderAnswers(ISLANDER_BOT[islander.tier], `${islander.id}|${seed}`, ARENA.maxTurns, !!foeMove);
    const rand = seeded(`${vil?.id ?? mentor?.world}|${seed}|bot`);
    const profile = vil ? villainBot(vil) : mentor!.bot;
    return Array.from({ length: ARENA.maxTurns }, () => ({ ...botAnswer(profile, rand), power: false }));
  }, [mentor, islander, vil, foeMove, seed]);
  const botPowerAt = bot.findIndex((b) => b.power);
  // Your own power: its battle move, once a match. Starters have none.
  const me = charOf(look);
  const myPower = CAST_READY ? powerOf(me.id) : undefined;
  const myMove = CAST_READY ? moveOf(me.id) : undefined;
  const [powerUsed, setPowerUsed] = useState(false);
  const [foeUsedAt, setFoeUsedAt] = useState<number | null>(null);
  // Moves still working on each side, and instant heals on the current question.
  const [myAct, setMyAct] = useState<Active | null>(null);
  const [foeAct, setFoeAct] = useState<Active | null>(null);
  const [heal, setHeal] = useState({ me: 0, foe: 0 });
  // The big "X used Y!" moment, the clue (Deep Dive) and the hidden wrong answer (Second Look).
  const [show, setShow] = useState<{ who: "me" | "foe"; i: number; title: string; line: string; kind: MoveKind; n: number } | null>(null);
  const [clue, setClue] = useState<{ i: number; text: string } | null>(null);
  // The move plays on the stage for 2.2 s before any live card takes its place on a phone.
  const [moveOver, setMoveOver] = useState(0);
  useEffect(() => {
    if (!show) return;
    const id = setTimeout(() => setMoveOver(show.n), 2200);
    return () => clearTimeout(id);
  }, [show]);
  const [gone, setGone] = useState<{ i: number; id: string } | null>(null);
  const [hint, setHint] = useState<{ i: number; card?: PowerCard; note?: string; loading?: boolean } | null>(null);
  // The bot's live CoinGecko card, shown next to its move when it loads and is safe for this question.
  const [botCard, setBotCard] = useState<{ i: number; card: PowerCard } | null>(null);
  const [i, setI] = useState(0);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [picked, setPicked] = useState<{ choice: string | null; ms: number } | null>(null);
  const [now, setNow] = useState(0);
  // Story lines (content/story.ts, the lessons session's dialogue pass): the villain or mentor speaks in the log.
  const vLines = vil ? VILLAIN_LINES[vil.id] : undefined;
  const quote = (text: string) => `${foe}: “${text}”`;
  const opening = vLines?.intro ?? (mentor ? MENTOR_STORY[mentor.world]?.fightIntro : undefined);
  const [log, setLog] = useState<string[]>(() => [`${foe} steps into the ring.`, ...(opening ? [quote(opening)] : [])]);
  const startedAt = useRef(0);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);
  const q = questions[i % questions.length];
  const reveal = picked !== null;
  // Clocks this question: moves add time to yours or take it off the other side's.
  const myLimit = clockMs(myAct, foeAct);
  const foeLimit = clockMs(foeAct, myAct);
  // The bot's answer: Second Look or Deep Dive used this question means it gets it right; a shorter clock can run out.
  const b0 = bot[i];
  const helped = foeUsedAt === i && !!(foeMove?.removeWrong || foeMove?.clue);
  const bi = helped ? { ...b0, correct: true } : b0.ms >= foeLimit ? { ...b0, correct: false, ms: foeLimit } : b0;
  // HP at the start of this question (after any heal used on it).
  const myStart = hpLeft(lost(turns, "you") - heal.me, myMax);
  const foeStart = hpLeft(lost(turns, "them") - heal.foe, foeMax);

  /** Uses a side's move: heals at once, starts what lasts, plays the move and adds the live card. */
  function fire(who: "me" | "foe") {
    const move = who === "me" ? myMove : foeMove;
    const power = who === "me" ? myPower : foePower;
    if (!move || !power) return;
    const self = who === "me" ? { hp: myStart, max: myMax } : { hp: foeStart, max: foeMax };
    const nm = who === "me" ? me.name : foe;
    const h = instantHeal(move, self);
    if (h) setHeal((x) => ({ ...x, [who]: x[who] + h }));
    if (who === "me") {
      setMyAct(activate(move));
      setPowerUsed(true);
      if (move.removeWrong) {
        const id = wrongToRemove(q);
        if (id) setGone({ i, id });
      }
      if (move.clue) {
        const text = clueFor(q);
        if (text) setClue({ i, text });
      }
    } else {
      setFoeAct(activate(move));
      setFoeUsedAt(i);
    }
    const line = h ? `${nm} healed ${Math.round((h / self.max) * 100)}%!` : `${move.short}!`;
    setShow({ who, i, title: `${nm} used ${power.name}!`, line, kind: move.kind, n: Date.now() });
    sfx(move.kind);
    setLog((l) => [...l, `${nm} used ${power.name}!`, line].slice(-4));
    // The live CoinGecko card rides along when it loads and can't give the answer away.
    if (power.missionOnly) return;
    if (who === "me") setHint({ i, loading: true });
    fetchPower(power.kind, powerCoinFor(q)).then((card) => {
      const safe = card && hintCard(card, q);
      if (who === "me") setHint(safe ? { i, card: safe } : null);
      else if (safe) setBotCard({ i, card: safe });
    });
  }

  function firePower() {
    if (reveal || powerUsed) return;
    if (!myMove) return setHint({ i, note: "Unlock a character to get a power." });
    if (blockedReason(myMove, { hp: myStart, max: myMax }, { hp: foeStart, max: foeMax }, q)) return;
    fire("me");
  }

  // The islander uses its move from its power turn on, as soon as it can (a heal waits until it's under 60% HP).
  useEffect(() => {
    if (!foeMove || foeUsedAt !== null || botPowerAt < 0 || i < botPowerAt) return;
    const self = { hp: foeStart, max: foeMax };
    if (blockedReason(foeMove, self, { hp: myStart, max: myMax }, q)) return;
    if (foeMove.needs === "hurt" && self.hp > self.max * 0.6) return;
    fire("foe");
    // Once per question, at its start.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  // The clock: restarts on each question, stops once you've answered.
  useEffect(() => {
    startedAt.current = performance.now();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(0);
    // Every third question the villain thinks out loud (content/story.ts).
    if (vLines && i % 3 === 2) setLog((l) => [...l, quote(vLines.think)].slice(-4));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);
  useEffect(() => {
    if (reveal) return;
    const id = setInterval(() => setNow(performance.now() - startedAt.current), 100);
    return () => clearInterval(id);
  }, [i, reveal]);
  const elapsed = reveal ? picked.ms : Math.min(now, myLimit);
  useEffect(() => {
    if (!reveal && now >= myLimit) setPicked({ choice: null, ms: myLimit });
  }, [now, reveal, myLimit]);

  // Both answers in: damage each way, with coin strength and any move working (lib/battleMoves.ts resolve).
  const res = reveal
    ? resolve(
        { answer: { right: picked.choice === q.answer, ms: picked.ms }, limitMs: myLimit, coin: st.me.mult, active: myAct, hp: myStart, max: myMax, chart: !!q.visual },
        { answer: { right: bi.correct, ms: bi.ms }, limitMs: foeLimit, coin: st.foe.mult, active: foeAct, hp: foeStart, max: foeMax, chart: !!q.visual },
      )
    : null;
  const fx: Fx = res ? { toThem: res.toThem, toYou: res.toYou } : null;

  // After the answer: the hits play out, the log updates, then the next question (or the knockout).
  useEffect(() => {
    if (!picked || !res) return;
    const b = bi;
    const right = picked.choice === q.answer;
    const turn: Turn = {
      you: { choice: picked.choice, ms: picked.ms, pts: res.toThem, heal: heal.me + res.healMe },
      them: { correct: b.correct, ms: b.ms, pts: res.toYou, heal: heal.foe + res.healFoe },
    };
    const notes = (who: "me" | "foe") => res.notes.filter((n) => n.who === who).map((n) => n.text);
    const lines = [
      right ? `You answer in ${(picked.ms / 1000).toFixed(1)} s!` : picked.choice ? "You pick the wrong answer." : "Time's up!",
      ...(res.toThem ? [`${res.toThem} damage to ${foe}.`] : []),
      ...notes("foe"),
      b.correct ? `${foe} answers in ${(b.ms / 1000).toFixed(1)} s!` : `${foe} gets it wrong.`,
      ...(res.toYou ? [`${res.toYou} damage to ${name}.`] : []),
      ...notes("me"),
      // A villain stings when you're right and gloats when you're wrong; every third question they think out loud.
      ...(vLines ? [quote(right ? vLines.hurt : vLines.gloat)] : []),
    ];
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLog((l) => [...l, ...lines].slice(-4));
    // Sounds in step with the animation: your hit lands first, theirs ~0.8 s later (kit.css is-hit-late).
    const blockedOn = (who: "me" | "foe") => res.notes.some((n) => n.who === who && n.text === "Hit blocked!");
    if (res.toThem) sfx(res.toThem >= BIG_HIT ? "bigHit" : "hit");
    else if (blockedOn("foe")) sfx("blocked");
    const late = setTimeout(() => (res.toYou ? sfx(res.toYou >= BIG_HIT ? "bigHit" : "hurt") : blockedOn("me") && sfx("blocked")), 800);
    const endsHere = hpLeft(lost([...turns, turn], "them"), foeMax) === 0 || hpLeft(lost([...turns, turn], "you"), myMax) === 0;
    const koAt = endsHere ? setTimeout(() => sfx("ko"), 1300) : undefined;
    const id = setTimeout(() => {
      const next = [...turns, turn];
      const ko = hpLeft(lost(next, "them"), foeMax) === 0 || hpLeft(lost(next, "you"), myMax) === 0;
      if (ko || i + 1 >= ARENA.maxTurns) done.current(next, { myMax, foeMax });
      else {
        setTurns(next);
        setMyAct(res.meAfter);
        setFoeAct(res.foeAfter);
        setHeal({ me: 0, foe: 0 });
        setPicked(null);
        setI(i + 1);
      }
    }, endsHere ? 2900 : 2400);
    return () => {
      clearTimeout(id);
      clearTimeout(late);
      if (koAt) clearTimeout(koAt);
    };
    // res is derived from picked; listing it would restart the timer on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked]);

  const myHp = hpLeft(myMax - myStart + (fx?.toYou ?? 0) - (res?.healMe ?? 0), myMax);
  const foeHp = hpLeft(foeMax - foeStart + (fx?.toThem ?? 0) - (res?.healFoe ?? 0), foeMax);
  const left = Math.max(0, (myLimit - elapsed) / 1000);
  const secs = Math.ceil(left);
  // The clock ticks out loud in its last 3 seconds.
  useEffect(() => {
    if (!reveal && secs > 0 && secs <= 3) sfx("tick");
  }, [secs, reveal]);
  // Big hits shake the stage; a knockout flashes it.
  const bigHit = !!fx && Math.max(fx.toThem, fx.toYou) >= BIG_HIT;
  const koNow = !!res && (hpLeft(lost(turns, "them") + res.toThem - res.healFoe, foeMax) === 0 || hpLeft(lost(turns, "you") + res.toYou - res.healMe, myMax) === 0);
  const botDone = reveal || elapsed >= bi.ms;
  const pct = (hp: number, max: number = ARENA.hp) => `${(hp / max) * 100}%`;
  const moveNow = show?.i === i && !reveal && show.n !== moveOver ? show : null;
  const fired = botCard?.i === i && !moveNow;
  // A power card is on screen (yours or the islander's), once the move has played. On short screens it takes the stage's place.
  const mineOpen = hint?.i === i && !!(hint.card || hint.loading) && !moveNow;
  const powerOpen = mineOpen || (fired && !reveal);
  // Long names ("The Exchange King") shrink before they get cut off.
  const fitMe = useFitText(name);
  const fitFoe = useFitText(foe);
  const reason = myMove && !powerUsed && !reveal ? blockedReason(myMove, { hp: myStart, max: myMax }, { hp: foeStart, max: foeMax }, q) : "";
  const choices = q.choices.filter((c) => !(gone?.i === i && c.id === gone.id));
  const pose = battlePose({ reveal, botDone, toThem: fx?.toThem ?? 0, toYou: fx?.toYou ?? 0, foeHp, myHp });

  return (
    <section className={`battle${powerOpen ? " has-power" : ""}${q.visual ? " has-live" : ""}`} aria-label={`Arena battle against ${foe}`}>
      <header className="battle__top">
        <div className="battle__fighter">
          <MyAvatar size={56} className="battle__face" />
          <div className="battle__meta">
            <p className="battle__name" ref={fitMe}>
              {name} <span className="battle__tag battle__tag--you">Player</span>
            </p>
            <div className={`battle__hp${moveNow?.who === "me" && moveNow.kind === "heal" ? " is-heal" : ""}`} aria-label={`Your HP ${myHp} of ${myMax}`}>
              <span style={{ width: pct(myHp, myMax) }} />
            </div>
            <small>
              <span className="battle__hpnum">{myHp}<span className="battle__hpnum-max"> / {myMax}</span> HP</span> <CoinBadge s={st.me} className="battle__coin" />
            </small>
            {myAct && <span className={`battle__fxbadge battle__fxbadge--${myAct.move.kind}`}>{myAct.move.short}</span>}
          </div>
        </div>
        <div className="battle__vs">
          <small>Versus · {worldTitle}</small>
          <b>VS</b>
        </div>
        <div className="battle__fighter battle__fighter--foe">
          <div className="battle__meta">
            <p className="battle__name" ref={fitFoe}>
              <span className={`battle__tag${vil ? " battle__tag--villain" : ""}`}>{vil ? (vil.kind === "boss" ? "Big boss" : "Villain") : islander ? "Islander" : "Mentor"}</span>
              <span className="battle__tag">Bot</span> {foe}
            </p>
            <div className={`battle__hp battle__hp--foe${moveNow?.who === "foe" && moveNow.kind === "heal" ? " is-heal" : ""}`} aria-label={`${foe}'s HP ${foeHp} of ${foeMax}`}>
              <span style={{ width: pct(foeHp, foeMax) }} />
            </div>
            <small>
              <span className="battle__hpnum">{foeHp}<span className="battle__hpnum-max"> / {foeMax}</span> HP</span> {islander && <CoinBadge s={st.foe} className="battle__coin" />}
            </small>
            {foeAct && <span className={`battle__fxbadge battle__fxbadge--${foeAct.move.kind}`}>{foeAct.move.short}</span>}
          </div>
          {who && <ArtSlot id={who.face} className="battle__face" alt={foe} />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {islander && <img src={charArt(islander)} className="battle__face battle__face--islander" alt={foe} />}
          {vil && (
            <span
              className="battle__face battle__face--villain"
              aria-hidden
              style={{ ["--hx" as string]: HEAD_CROP[vil.id][0], ["--hy" as string]: HEAD_CROP[vil.id][1], ["--hs" as string]: HEAD_CROP[vil.id][2] }}
            >
              <VillainFigure v={vil} />
            </span>
          )}
        </div>
      </header>

      <div className={`battle__stage${bigHit ? " is-shake" : ""}${koNow ? " is-ko" : ""}`}>
        {/* The arena (owner 2026-12-13: battles happen in the arena, not in the worlds). Its 3:2 box covers the stage
            like the image does, so the fighters stand on the rings painted in the floor at any screen size. */}
        <div className={`battle__arena${vil ? ` battle__arena--villain battle__arena--${vil.kind} battle__arena--${vil.id}` : ""}`}>
          {/* A villain fights in their own lair (art slot, docs/STORY.md). Until it passes QC: the Arena, in shadow. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="battle__arena-bg" src={vil && LAIRS_READY.includes(vil.id) ? lairArt(vil.id) : ARENA_SCENE} alt="" aria-hidden draggable={false} />
          {/* Lair mood (owner 2026-12-13: lair art after the hackathon): a colour tint over the colosseum, under the
              fighters, so they stay readable. Light dim only, no blur. Colours per villain in kit.css. */}
          {vil && !LAIRS_READY.includes(vil.id) && <span className="battle__tint" aria-hidden />}
          {/* Owner 2026-12-14 ("the arena needs more saturation"): a colour wash on the pastel colosseum, under the fighters. */}
          {!vil && <span className="battle__wash" aria-hidden />}
          {/* Owner 2026-12-14 ("i mean more value"): dark edges and sky, lit floor, so the stage has real light and shade. */}
          {!vil && <span className="battle__shade" aria-hidden />}
          {/* The rings are drawn in code on the ring-free floor, where the painted ones were (QC 2026-12-13). */}
          <span className="battle__floor-ring battle__floor-ring--blue" aria-hidden />
          <span className="battle__floor-ring battle__floor-ring--red" aria-hidden />
          <div className="battle__anchor battle__anchor--foe">
            <div
              className={`battle__spot battle__spot--foe ${fx?.toThem ? "is-hit" : ""} ${fx?.toYou ? "is-lunge-foe" : ""}`}
              key={`foe-${i}-${reveal}`}
              // The spot is as wide as full.webp, so wider poses spread evenly around the same centre.
              style={who ? { aspectRatio: String(asset(who.art).ratio) } : islander || vil ? { aspectRatio: String(CHAR_RATIO) } : undefined}
            >
              {/* Full-body art (the mood poses are cut at the hips). Battle reactions swap in as each passes QC. */}
              {who && <MentorSprite art={who.art} pose={pose} alt={foe} />}
              {islander && <IslanderSprite c={islander} pose={pose} />}
              {vil && <VillainFigure v={vil} pose={pose} className="ui-art battle__mentor battle__islander battle__villain" />}
              {fx?.toThem ? <span className="battle__dmg">-{fx.toThem}</span> : null}
              {moveNow?.who === "foe" && <MoveFx key={moveNow.n} kind={moveNow.kind} />}
            </div>
          </div>
          <div className="battle__anchor battle__anchor--me">
            <div className={`battle__spot battle__spot--me ${fx?.toYou ? "is-hit-late" : ""} ${fx?.toThem ? "is-lunge" : ""}`} key={`me-${i}-${reveal}`}>
              <PlayerBack look={look} />
              {moveNow?.who === "me" && <MoveFx key={moveNow.n} kind={moveNow.kind} />}
              {fx?.toYou ? <span className="battle__dmg battle__dmg--late">-{fx.toYou}</span> : null}
            </div>
          </div>
        </div>
        {/* The special move, Pokémon-style: the move name big, then its plain effect. */}
        {moveNow && (
          <p key={moveNow.n} className={`battle__moveban battle__moveban--${moveNow.kind}${moveNow.who === "foe" ? " is-foe" : ""}`} role="status">
            <b>{moveNow.title}</b>
            <span>{moveNow.line}</span>
          </p>
        )}
        {hint?.i === i && hint.note && <p className="battle__powernote" role="status">{hint.note}</p>}
        <p className="battle__status" hidden={!!moveNow}>{reveal ? "" : botDone ? `${foe} has answered…` : `${foe} is thinking…`}</p>
        <ol className="battle__log" aria-live="polite">
          {log.map((l, k) => (
            <li key={`${i}-${k}-${l}`} className={l.startsWith(`${foe}: “`) ? "is-say" : undefined}>{l}</li>
          ))}
        </ol>
      </div>

      {/* A power's live card sits under the stage as one tidy strip, so it never covers the fighters (owner 2026-12-13: "think like a designer"). */}
      {mineOpen && hint ? (
        <div className="battle__power battle__power--mine" role="region" aria-label={`Your power: ${myPower?.name}`}>
          <p className="battle__power-who">
            <b>{myMove?.card ?? myPower?.name} · live</b>
            <button type="button" className="battle__power-close" onClick={() => setHint(null)} aria-label="Hide the power card">×</button>
          </p>
          {hint.card ? <PowerCardView card={hint.card} power={myPower} strip /> : <p className="battle__power-wait">Reading CoinGecko…</p>}
        </div>
      ) : fired && botCard && foeUsedAt === i && !reveal ? (
        <div className="battle__power battle__power--foe" role="region" aria-label={`${foe}'s power: ${foePower?.name}`}>
          <p className="battle__power-who">
            <b>{foeMove?.card ?? foePower?.name} · live</b>
            <button type="button" className="battle__power-close" onClick={() => setBotCard(null)} aria-label="Hide the power card">×</button>
          </p>
          <PowerCardView card={botCard.card} power={foePower} strip />
        </div>
      ) : null}

      <div className="battle__panel">
        <div className="battle__side">
          <span className="battle__btn is-on">Moves</span>
          <button
            type="button"
            className={`battle__btn battle__btn--power${powerUsed ? " is-used" : ""}${!myMove ? " is-none" : ""}${reason ? " is-wait" : ""}`}
            onClick={firePower}
            disabled={reveal || powerUsed || !!reason}
            title={myMove && myPower ? `${myPower.name}: ${myMove.short}` : "Unlock a character to get a power"}
          >
            {powerUsed ? "Used" : myMove && myPower ? (
              <>
                <b>{myPower.name}</b>
                <small>{reason || myMove.short}</small>
              </>
            ) : (
              "Power"
            )}
          </button>
          <button type="button" className="battle__btn" onClick={onQuit}>
            Forfeit
          </button>
          <VolumeControl className="battle__vol" up />
        </div>
        <div className="battle__main">
          <div className="battle__q">
            <div className={`battle__timer${!reveal && secs <= 3 ? " is-low" : ""}`} role="timer" aria-label={`${Math.ceil(left)} seconds left`} style={{ ["--left" as string]: String(left / ARENA.secondsPerQuestion) }}>
              <span>{Math.ceil(left)}</span>
            </div>
            <div className="battle__qtext">
              {q.data && !q.visual && (
                <p className="battle__live">
                  Live · CoinGecko · {new Date(q.data.fetchedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
              )}
              <h2>{q.prompt}</h2>
              {clue?.i === i && <p className="battle__clue">Clue: {clue.text}</p>}
            </div>
          </div>
          {/* Owner rule: every live question shows its data (a chart, a dial or a list) above the answers. */}
          {q.visual && <VisualView visual={q.visual} className="battle__data" tag={`Live · CoinGecko · ${q.data ? new Date(q.data.fetchedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}`} />}
          <div className={`battle__moves battle__moves--${choices.length}`}>
            {choices.map((c, k) => {
              const state = !reveal ? "" : c.id === q.answer ? "is-right" : c.id === picked.choice ? "is-wrong" : "is-dim";
              return (
                <button key={c.id} type="button" className={`battle__move ${state} ${reveal && c.id === picked.choice ? "is-picked" : ""}`} disabled={reveal} onClick={() => setPicked({ choice: c.id, ms: Math.round(performance.now() - startedAt.current) })}>
                  <span className="battle__move-tag">Move {String.fromCharCode(65 + k)}</span>
                  <b>{c.label}</b>
                  <small>{reveal ? (c.id === q.answer ? "Right answer" : "") : "Faster = harder hit"}</small>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Shrinks a one-line label's font (down to 75%) until it fits, then lets it take two lines; never cuts it off. */
function useFitText(text: string) {
  const ref = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = "";
      el.classList.remove("is-two-lines");
      const base = parseFloat(getComputedStyle(el).fontSize);
      let size = base;
      while (el.scrollWidth > el.clientWidth && size > base * 0.75) {
        size -= 0.5;
        el.style.fontSize = `${size}px`;
      }
      // Still too long at 75%: two lines at that size rather than tiny text or "…".
      if (el.scrollWidth > el.clientWidth) el.classList.add("is-two-lines");
    };
    fit();
    // The display font may arrive after the first measure.
    void document.fonts?.ready.then(fit);
    // Refit only when the width changes (the font change itself alters the height).
    let w = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth !== w) {
        w = el.clientWidth;
        fit();
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [text]);
  return ref;
}

/** Damage at or above this shakes the stage and plays the heavy hit. */
const BIG_HIT = 450;

/** Confetti for a win, drawn in CSS: 28 pieces in the game's colours, falling once. */
function Confetti() {
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: 28 }, (_, k) => (
        <i key={k} style={{ ["--x" as string]: `${(k * 37) % 100}%`, ["--d" as string]: `${(k % 7) * 0.12}s`, ["--r" as string]: `${(k * 53) % 360}deg`, ["--c" as string]: ["#ffd23f", "#9945ff", "#14f195", "#ff6b8b", "#5ab8ff"][k % 5] }} />
      ))}
    </div>
  );
}

/** A move's effect on the fighter (CSS only, crisp): a glow on the floor ring, sparkles rising up the sides from the
 *  feet, never over the face. The fighter's own outline glows in the move's colour (kit.css). */
function MoveFx({ kind }: { kind: MoveKind }) {
  return (
    <span className={`battle__movefx battle__movefx--${kind}`} aria-hidden>
      {Array.from({ length: 8 }, (_, k) => (
        <i key={k} />
      ))}
    </span>
  );
}

/** Your rival joins your crew (once, after the first Masked Council win). Short, plain lines (owner rule). */
function CrewScene() {
  const p = useProgression();
  const id = rivalFor(p.profile.gender, p.profile.rival);
  const name = RIVALS[id].name;
  return (
    <div className="arena-result__crew">
      <ArtSlot id={`flat.${id}.cheer`} className="arena-result__crew-art" alt={name} />
      <div>
        <p>
          <b>{name}:</b> “Okay, okay. You’re the real raider-hunter, not me. Can I join your crew?”
        </p>
        <p className="arena-result__home">Dario and Nathalie join your crew. Play as either one, free.</p>
        <Link className="ui-btn ui-btn--ghost" href="/play/me">
          See your crew
        </Link>
      </div>
    </div>
  );
}

function Result({ view, onAgain, onBack, onVillain }: { view: Extract<View, { kind: "result" }>; onAgain: () => void; onBack: () => void; onVillain: (id: VillainId) => void }) {
  const islander = playerChar(view.foe);
  const vil = villain(view.villain);
  const who = islander || vil ? undefined : MENTORS[view.world];
  // HP left on each side at the end.
  const you = hpLeft(lost(view.turns, "you"), view.myMax);
  const them = hpLeft(lost(view.turns, "them"), view.foeMax);
  const qAt = (k: number) => view.questions[k % view.questions.length];
  const right = view.turns.filter((t, k) => t.you.choice === qAt(k).answer).length;
  const p = useProgression();
  const equipped = readArena(readTopia(p.topia)).gear;
  const won = view.outcome === "win";
  // First win over a mentor: they send you up the mountain, to their world's villain (docs/STORY.md).
  const next = who && won && view.award.firstWin ? villainOfWorld(view.world) : undefined;
  const home = vil?.world ? MENTORS[vil.world] : undefined;
  // A fanfare for a win, a short sad sting for a loss.
  useEffect(() => {
    if (view.outcome !== "draw") sfx(view.outcome === "win" ? "win" : "lose");
  }, [view.outcome]);
  return (
    <div className="arena-result">
      {won && <Confetti />}
      <Tape as="h2" tone={won ? "gold" : view.outcome === "draw" ? "mint" : "pink"}>
        {won ? (vil ? `${vil.name}: caught!` : "You win!") : view.outcome === "draw" ? "Draw!" : `${vil?.name ?? islander?.name ?? who?.name ?? "Your mentor"} wins!`}
      </Tape>
      {who && <ArtSlot id={won ? who.moods.proud : who.moods.cheer} className="arena-result__mentor" alt={who.name} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {islander && <img src={charArt(islander)} className="arena-result__mentor arena-result__islander" alt={islander.name} />}
      {vil && <VillainFigure v={vil} pose={won ? "ko" : "win"} className="arena-result__mentor arena-result__villain" />}
      <p className="arena-result__score">
        <b>{you}</b> HP – <b>{them}</b> HP
      </p>
      <p className="arena__note">
        You got {right} of {view.turns.length} right.
      </p>
      {view.award.topia > 0 && (
        <p className="arena-result__pay">
          +{view.award.topia.toLocaleString("en-US")} $TOPIA
          {vil && view.award.firstWin && <small>Stolen $TOPIA returned to the islanders</small>}
        </p>
      )}
      {/* Story lines (content/story.ts): the villain's last word, or the mentor's after a loss. */}
      {vil && (
        <p className="arena-result__say">
          <b>{vil.name}:</b> “{won ? VILLAIN_LINES[vil.id].ko : VILLAIN_LINES[vil.id].win}”
        </p>
      )}
      {who && !won && view.outcome === "loss" && MENTOR_STORY[view.world] && (
        <p className="arena-result__say">
          <b>{who.name}:</b> “{MENTOR_STORY[view.world].fightLose}”
        </p>
      )}
      {next && (
        <div className="arena-result__sendoff">
          <p>
            {/* fightWin already ends with MENTOR_SENDOFF. */}
            <b>{who?.name}:</b> “{MENTOR_STORY[view.world]?.fightWin ?? MENTOR_SENDOFF}”
          </p>
          <TactileButton tone="mint" onClick={() => onVillain(next.id)}>
            Fight {next.name}
          </TactileButton>
        </div>
      )}
      {vil && won && view.award.firstWin && home && <p className="arena-result__home">{home.name}&apos;s home is fixed. The raiders are gone from it.</p>}
      {vil?.kind === "gate" && won && view.award.firstWin && <p className="arena-result__home">The fortress doors open. The Masked Council is waiting in the top chamber.</p>}
      {vil?.kind === "gate" && won && (
        <div className="arena-result__sendoff">
          <TactileButton tone="mint" onClick={() => onVillain("mastermind")}>
            Fight The Masked Council
          </TactileButton>
        </div>
      )}
      {/* docs/STORY.md: after the first Masked Council win, your rival admits you're the hero and joins your crew;
          Dario and Nathalie both become playable, free (content/players.ts, milestone "council"). */}
      {vil?.kind === "boss" && won && view.award.firstWin && <CrewScene />}
      {/* The ending (docs/STORY.md): after the big boss. */}
      {vil?.kind === "boss" && won && (
        <div className="arena-result__credits">
          <p className="arena-result__home">The raiders are gone. Every home is rebuilt, the stolen $TOPIA is returned, and the island throws a party.</p>
          <p className="arena__note">Thanks for playing Soltopia.</p>
        </div>
      )}
      {vil?.story && won && <TrueStoryCard v={vil} story={vil.story} />}
      {view.award.gear && (
        <div className="arena-result__gear">
          <GearIcon gear={view.award.gear} big />
          <b>New gear: {view.award.gear.name}</b>
          <span>
            {view.award.gear.what}. {equipped.includes(view.award.gear.id) ? "You're wearing it." : "Wear it from the Arena page."}
          </span>
        </div>
      )}
      {view.award.capped && <p className="arena__note">Today&apos;s {ARENA.rematchPaidPerDay} paid Arena wins are used up. Come back tomorrow.</p>}
      <ol className="arena-result__list">
        {view.turns.map((t, k) => {
          const q = qAt(k);
          const ok = t.you.choice === q.answer;
          return (
            <li key={k} className={ok ? "is-right" : "is-wrong"}>
              <span>{q.prompt}</span>
              <small>
                {ok ? `+${t.you.pts}` : t.you.choice ? "Wrong" : "Out of time"} · answer: {q.choices.find((c) => c.id === q.answer)?.label}
              </small>
            </li>
          );
        })}
      </ol>
      {won && <ShareOnX className="results__share" />}
      <div className="results__actions">
        <TactileButton big onClick={onAgain}>
          Rematch
        </TactileButton>
        <TactileButton tone="ghost" onClick={onBack}>
          {vil ? "Rug Mountain" : islander ? "Other islanders" : "Other mentors"}
          <NextArrow />
        </TactileButton>
      </div>
    </div>
  );
}

/** Art on an Arena mode card (owner 2026-12-14: the cards were missing images): one or two figures on the right. */
function ModeArt({ srcs }: { srcs: string[] }) {
  return (
    <span className={`arena__mode-art${srcs.length > 1 ? " is-pair" : ""}`} aria-hidden>
      {srcs.map((src) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} src={src} alt="" className="arena__mode-fig" loading="lazy" draggable={false} />
      ))}
    </span>
  );
}
