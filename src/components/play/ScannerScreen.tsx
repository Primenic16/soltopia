"use client";
// Arnold's big market screen (owner 2026-12-14): paste any token's contract address, pay 20 $TOPIA,
// and the island's big screen shows live CoinGecko onchain facts: a chart, big numbers and a plain-words
// risk checklist. Charged only after a lookup that found the token. Facts only, never advice.
// Replaces ArnoldBillboard (cut list 2026-12-14, item 16). Entry point: the Map landmark (ScannerCard).
import "./scanner.css";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CampaignIndex } from "@/lib/campaign/types";
import { api } from "@/lib/api";
import { progression } from "@/lib/progressionStore";
import { EARN_RULES, readTopia } from "@/lib/topia";
import { ageText, checkAddress, NETWORKS, SCAN_PRICE, scanThenCharge, usdPrice, usdShort, addressKind, type ScanNetwork, type ScanOutcome, type ScanResponse, type ScanResult } from "@/lib/scanner/scan";
import { dexName } from "@/lib/market/onchain";
import { pctChange, rowChips, type ListRow, type MarketList } from "@/lib/scanner/lists";
import { ArtSlot, TactileButton } from "@/components/ui";
import { ARNOLD } from "@/content/arnold";
import { CoinGeckoCredit } from "./CoinGecko";
import { LiveSource } from "./LiveSource";
import { Hud, PlayShell } from "./PlayShell";

/** A well-known token to try (Jupiter's JUP on Solana). Only fills the box; the player still confirms and pays. */
const EXAMPLE = { label: "JUP on Solana", address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", network: "solana" as ScanNetwork };

type View = { kind: "idle" } | { kind: "confirm"; address: string; network: ScanNetwork } | { kind: "scanning" } | ScanOutcome;

const short = (a: string) => (a.length > 14 ? `${a.slice(0, 6)}…${a.slice(-5)}` : a);
const netLabel = (n: ScanNetwork) => NETWORKS.find((x) => x.id === n)!.label;

export function ScannerScreen({ campaign }: { campaign: CampaignIndex }) {
  const [address, setAddress] = useState("");
  const [network, setNetwork] = useState<ScanNetwork>("solana");
  const [view, setView] = useState<View>({ kind: "idle" });
  const [inputError, setInputError] = useState<string | null>(null);
  const busy = useRef(false);

  const onType = (v: string) => {
    setAddress(v);
    setInputError(null);
    // A 0x address can't be Solana, and a base58 one can't be Base/Ethereum: switch the pill for them.
    const kind = addressKind(v);
    if (kind === "evm" && network === "solana") setNetwork("base");
    if (kind === "solana" && network !== "solana") setNetwork("solana");
  };

  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t) onType(t.trim());
    } catch {
      setInputError("Your browser blocked pasting. Long-press the box and paste instead.");
    }
  };

  const ask = () => {
    const c = checkAddress(address, network);
    if (!c.ok) return setInputError(c.error);
    setView({ kind: "confirm", address: c.address, network: c.network });
  };

  const run = async (addr: string, net: ScanNetwork) => {
    if (busy.current) return;
    busy.current = true;
    setView({ kind: "scanning" });
    const outcome = await scanThenCharge(
      async () => {
        const res = await fetch(api(`/api/scan?network=${net}&address=${encodeURIComponent(addr)}`), { cache: "no-store" });
        return (await res.json()) as ScanResponse;
      },
      () => progression.payScan(SCAN_PRICE),
    );
    busy.current = false;
    setView(outcome);
  };

  return (
    <PlayShell tone="twilight" tab="adventure">
      {(p) => {
        const balance = readTopia(p.topia).balance;
        const broke = balance < SCAN_PRICE;
        return (
          <>
            <Hud p={p} campaign={campaign} back={{ href: "/play/map", label: "Map" }} />
            <section className="scan">
              <p className="territory__eyebrow">Landmark · Arnold&apos;s market screen</p>
              <h1 className="territory__title">The Big Screen</h1>

              <div className="scan__board">
                <div className="scan__screen" aria-live="polite">
                  <p className="scan__led">
                    <span className="scan__live" aria-hidden /> LIVE · Token check
                  </p>

                  {view.kind === "ok" ? (
                    <Result r={view.result} charged={view.charged} />
                  ) : view.kind === "scanning" ? (
                    <p className="scan__msg">Arnold is reading the chain…</p>
                  ) : view.kind === "confirm" ? (
                    <div className="scan__confirm">
                      <p className="scan__msg">
                        Scan <b className="scan__mono">{short(view.address)}</b> on {netLabel(view.network)} for <b>{SCAN_PRICE} $TOPIA</b>?
                      </p>
                      <p className="scan__small">You only pay if Arnold finds the token.</p>
                      <div className="scan__row">
                        <TactileButton tone="mint" big onClick={() => void run(view.address, view.network)}>
                          Pay {SCAN_PRICE} and scan
                        </TactileButton>
                        <TactileButton tone="ghost" onClick={() => setView({ kind: "idle" })}>
                          Cancel
                        </TactileButton>
                      </div>
                    </div>
                  ) : (
                    <>
                      {view.kind === "error" && (
                        <p className="scan__error" role="alert">
                          {view.message}
                        </p>
                      )}
                      {view.kind === "broke" && (
                        <p className="scan__error" role="alert">
                          Arnold found it, but your balance dropped below {SCAN_PRICE} $TOPIA, so nothing was charged and the screen stays dark.
                        </p>
                      )}
                      <p className="scan__msg">Paste any token&apos;s contract address. I&apos;ll put its facts on the big screen.</p>
                    </>
                  )}
                </div>
                <div className="scan__legs" aria-hidden>
                  <i />
                  <i />
                </div>
              </div>

              {view.kind !== "ok" && view.kind !== "scanning" && view.kind !== "confirm" && (
                <div className="scan__form">
                  <div className="scan__nets" role="radiogroup" aria-label="Network">
                    {NETWORKS.map((n) => (
                      <button key={n.id} type="button" role="radio" aria-checked={network === n.id} className={network === n.id ? "is-on" : ""} onClick={() => (setNetwork(n.id), setInputError(null))}>
                        {n.label}
                      </button>
                    ))}
                  </div>
                  <label className="scan__label" htmlFor="scan-ca">
                    Contract address
                  </label>
                  <div className="scan__input">
                    <input
                      id="scan-ca"
                      value={address}
                      onChange={(e) => onType(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && !broke && ask()}
                      placeholder={network === "solana" ? "e.g. JUPyiw…sDvCN" : "0x…"}
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      inputMode="text"
                      aria-invalid={!!inputError}
                      aria-describedby={inputError ? "scan-err" : undefined}
                    />
                    <button type="button" className="scan__paste" onClick={() => void paste()}>
                      Paste
                    </button>
                  </div>
                  {inputError && (
                    <p id="scan-err" className="scan__inerr" role="alert">
                      {inputError}
                    </p>
                  )}
                  {!address && (
                    <button type="button" className="scan__example" onClick={() => (setNetwork(EXAMPLE.network), onType(EXAMPLE.address))}>
                      Not sure? Try an example: {EXAMPLE.label}
                    </button>
                  )}

                  <p className="scan__cost">
                    <span>
                      <span className="topia-coin" aria-hidden /> Each scan costs <b>{SCAN_PRICE} $TOPIA</b>
                    </span>
                    <span>
                      You have <b>{balance.toLocaleString("en-US")}</b>
                    </span>
                  </p>
                  {broke ? (
                    <div className="scan__broke">
                      <p>
                        <b>You need {SCAN_PRICE - balance} more $TOPIA.</b> Earn it by playing:
                      </p>
                      <ul>
                        {EARN_RULES.slice(0, 3).map((r) => (
                          <li key={r.what}>
                            {r.what} <b>{r.get}</b>
                          </li>
                        ))}
                      </ul>
                      <Link className="ui-btn ui-btn--ghost" href="/play/shop#earn-h">
                        All the ways to earn $TOPIA
                      </Link>
                    </div>
                  ) : (
                    <TactileButton big tone="primary" onClick={ask} disabled={!address.trim()}>
                      Scan for {SCAN_PRICE} $TOPIA
                    </TactileButton>
                  )}
                </div>
              )}

              {view.kind !== "ok" && view.kind !== "scanning" && view.kind !== "confirm" && (
                <MarketLists
                  onPick={(addr) => {
                    // Free to look; picking a token fills the box and offers the normal paid scan.
                    setAddress(addr);
                    setNetwork("solana");
                    setInputError(null);
                    if (!broke) setView({ kind: "confirm", address: addr, network: "solana" });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
              )}

              {view.kind === "ok" && (
                <TactileButton big tone="primary" className="scan__again" onClick={() => setView({ kind: "idle" })}>
                  Scan another token
                </TactileButton>
              )}

              <div className="scan__arnold">
                <ArtSlot id={ARNOLD.art} className="scan__gecko" alt="Arnold the gecko" />
                <p className="scan__bubble">
                  <b>Arnold</b>
                  {view.kind === "ok" ? arnoldLine(view.result) : "I read the chain, I never guess. Red flags are warning signs, not a verdict."}
                </p>
              </div>
              <p className="scan__facts">Facts, not advice. Arnold never says buy or sell.</p>
            </section>
          </>
        );
      }}
    </PlayShell>
  );
}

/** Arnold's one line about a result: counts the red flags, never a call. */
function arnoldLine(r: ScanResult): string {
  const bad = r.flags.filter((f) => f.level === "bad").length;
  const unknown = r.flags.filter((f) => f.level === "unknown").length;
  if (bad === 0) return `No red flags on ${r.symbol} today${unknown ? `, and ${unknown} thing${unknown === 1 ? "" : "s"} CoinGecko couldn't tell me` : ""}. Still: facts, not a promise.`;
  return `${bad} red flag${bad === 1 ? "" : "s"} on ${r.symbol}. Read each one before you trust anything you hear about it.`;
}

function Result({ r, charged }: { r: ScanResult; charged: number }) {
  const at = r.fetchedAt;
  const notAvail = <span className="scan__na">not available</span>;
  const num = (v: number | null, f: (n: number) => string, endpoint: string) => (v === null ? notAvail : <LiveSource endpoint={endpoint} fetchedAt={at}>{f(v)}</LiveSource>);
  const big = [
    { label: "Liquidity", v: num(r.liquidityUsd, usdShort, r.endpoints.token), sub: "money in its pools" },
    { label: "24h volume", v: num(r.volume24hUsd, usdShort, r.endpoints.token), sub: "traded today" },
    r.marketCapUsd !== null
      ? { label: "Market cap", v: num(r.marketCapUsd, usdShort, r.endpoints.token), sub: r.fdvUsd !== null ? `FDV ${usdShort(r.fdvUsd)}` : "FDV not available" }
      : { label: "FDV", v: num(r.fdvUsd, usdShort, r.endpoints.token), sub: "market cap not available" },
    { label: "Holders", v: num(r.holders, (n) => n.toLocaleString("en-US"), r.endpoints.info), sub: "wallets holding it" },
  ];
  return (
    <div className="scan__result">
      <div className="scan__head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {r.imageUrl ? <img className="scan__logo" src={r.imageUrl} alt="" width={44} height={44} /> : <span className="scan__logo is-empty" aria-hidden>{r.symbol.slice(0, 1)}</span>}
        <div className="scan__id">
          <b className="scan__sym">{r.symbol}</b>
          <span className="scan__name">
            {r.name} · {netLabel(r.network)}
          </span>
          <span className="scan__mono scan__addr">{short(r.address)}</span>
        </div>
      </div>

      <p className="scan__price">{r.priceUsd === null ? notAvail : <LiveSource endpoint={r.endpoints.token} fetchedAt={at}>{usdPrice(r.priceUsd)}</LiveSource>}</p>

      {r.chart ? <ScanChart r={r} /> : <p className="scan__nochart">Chart not available for this token.</p>}

      <ul className="scan__nums">
        {big.map((b) => (
          <li key={b.label}>
            <span className="scan__k">{b.label}</span>
            <b className="scan__v">{b.v}</b>
            <span className="scan__s">{b.sub}</span>
          </li>
        ))}
      </ul>

      <h2 className="scan__h">Risk checklist</h2>
      <ul className="scan__flags">
        {r.flags.map((f) => (
          <li key={f.id} className={`scan__flag is-${f.level}`}>
            <span className="scan__dot" aria-label={f.level === "good" ? "Green flag" : f.level === "bad" ? "Red flag" : f.level === "warn" ? "Watch out" : "Not available"}>
              {f.level === "good" ? "✓" : f.level === "bad" ? "!" : f.level === "warn" ? "~" : "?"}
            </span>
            <span>
              <b>{f.title}</b>
              <small>{f.detail}</small>
            </span>
          </li>
        ))}
      </ul>
      <LiveSource variant="chip" endpoint={r.endpoints.info} fetchedAt={at} className="scan__src">
        Checklist data
      </LiveSource>

      {r.pools.length > 0 && (
        <>
          <h2 className="scan__h">
            Biggest pools <small className="scan__hsub">pool size</small>
          </h2>
          <ul className="scan__pools">
            {r.pools.map((p) => (
              <li key={p.address}>
                <span>
                  {p.name} <small>on {dexName(p.dex)}</small>
                </span>
                <b>{p.liquidityUsd === null ? "n/a" : <LiveSource endpoint={r.endpoints.pools} fetchedAt={at}>{usdShort(p.liquidityUsd)}</LiveSource>}</b>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="scan__paid">
        Paid {charged} $TOPIA · {r.firstPoolAt ? `first pool opened ${ageText((Date.parse(at) - Date.parse(r.firstPoolAt)) / 86_400_000)} ago` : "pool age not available"}
      </p>
      <CoinGeckoCredit dark live lead="Data:" coin={r.coingeckoId ?? undefined} extra={`onchain data, ${new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`} />
    </div>
  );
}

const CW = 320;
const CH = 120;
const PAD = 6;

function ScanChart({ r }: { r: ScanResult }) {
  const c = r.chart!;
  const v = c.candles.map((k) => k.c);
  const lo = Math.min(...v);
  const hi = Math.max(...v);
  const span = hi - lo || hi * 0.001 || 1;
  const x = (i: number) => PAD + (i / (v.length - 1)) * (CW - 2 * PAD);
  const y = (n: number) => PAD + (1 - (n - lo) / span) * (CH - 2 * PAD);
  const pts = v.map((n, i) => `${x(i).toFixed(1)},${y(n).toFixed(1)}`).join(" ");
  const ch = ((v[v.length - 1] - v[0]) / v[0]) * 100;
  const up = ch >= 0;
  const hours = Math.max(1, Math.round((c.candles[c.candles.length - 1].t - c.candles[0].t) / 3_600_000));
  const range = c.timeframe === "day" ? `${v.length} days` : hours < 48 ? `${hours} hours` : `${Math.round(hours / 24)} days`;
  return (
    <figure className="scan__chart">
      <figcaption className={up ? "is-up" : "is-down"}>
        <LiveSource endpoint={r.endpoints.chart ?? r.endpoints.pools} fetchedAt={r.fetchedAt}>
          {up ? "▲ +" : "▼ "}
          {ch.toFixed(1)}%
        </LiveSource>{" "}
        <span>over the last {range}</span>
      </figcaption>
      <svg viewBox={`0 0 ${CW} ${CH}`} role="img" aria-label={`${r.symbol} price over the last ${range}: ${up ? "up" : "down"} ${Math.abs(ch).toFixed(1)}%`}>
        <defs>
          <linearGradient id="scan-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={up ? "#14f195" : "#ff6b8b"} stopOpacity="0.35" />
            <stop offset="1" stopColor={up ? "#14f195" : "#ff6b8b"} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={`${x(0)},${CH - PAD} ${pts} ${x(v.length - 1)},${CH - PAD}`} fill="url(#scan-fill)" />
        <polyline points={pts} fill="none" stroke={up ? "#14f195" : "#ff6b8b"} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <p className="scan__range">
        <span>Low {usdPrice(lo)}</span>
        <span>High {usdPrice(hi)}</span>
      </p>
      <p className="scan__pool">Price in the {c.poolName} pool · the past, not a forecast</p>
    </figure>
  );
}

/** The Map landmark: a big screen on the island that opens the scanner. */
export function ScannerCard() {
  return (
    <Link href="/play/scanner" className="scan-card">
      <span className="scan-card__screen" aria-hidden>
        <i>LIVE</i>
        <svg viewBox="0 0 120 40">
          <polyline points="2,30 18,26 30,32 44,18 58,22 72,10 86,16 100,6 118,12" fill="none" stroke="#14f195" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      </span>
      <span className="scan-card__text">
        <span className="scan-card__tag">Landmark</span>
        <b className="scan-card__title">Arnold&apos;s Big Screen</b>
        <span className="scan-card__sub">Check any token: live facts and red flags · {SCAN_PRICE} $TOPIA a scan</span>
      </span>
      <span className="scan-card__go" aria-hidden>
        Open
      </span>
    </Link>
  );
}

type Lists = { volume: MarketList; gainers: MarketList };

/** The two free lists: Solana tokens most traded today, and the biggest 24h price rises. Tap a token to scan it. */
function MarketLists({ onPick }: { onPick: (address: string) => void }) {
  const [state, setState] = useState<{ status: "loading" } | { status: "error" } | { status: "ready"; data: Lists }>({ status: "loading" });
  useEffect(() => {
    let live = true;
    fetch(api("/api/scan/lists"), { cache: "no-store" })
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok) throw new Error();
        return body as Lists;
      })
      .then((data) => live && setState({ status: "ready", data }))
      .catch(() => live && setState({ status: "error" }));
    return () => {
      live = false;
    };
  }, []);

  if (state.status === "loading") return <p className="scan-lists__msg">Loading today&apos;s market lists…</p>;
  if (state.status === "error") return <p className="scan-lists__msg">The market lists can&apos;t reach CoinGecko right now. Arnold never fills the gap with made-up numbers.</p>;
  const { volume, gainers } = state.data;
  return (
    <div className="scan-lists">
      <MarketListCard title="Most traded today" sub="Solana tokens with the most trading in 24 hours" list={volume} onPick={onPick} />
      <MarketListCard title="Biggest price rises today" sub="Solana tokens whose price rose most in 24 hours" warn="Big jumps often fall just as fast. Facts, not advice." list={gainers} onPick={onPick} />
      <p className="scan-lists__floor">Free to look. Only pools with at least $50k in them are listed. Tap a token to scan it for {SCAN_PRICE} $TOPIA.</p>
    </div>
  );
}

function MarketListCard({ title, sub, warn, list, onPick }: { title: string; sub: string; warn?: string; list: MarketList; onPick: (address: string) => void }) {
  const now = Date.parse(list.fetchedAt);
  const na = <span className="scan__na">n/a</span>;
  const src = (v: number | null, text: (n: number) => string) => (v === null ? na : <LiveSource endpoint={list.endpoint} fetchedAt={list.fetchedAt}>{text(v)}</LiveSource>);
  return (
    <section className="scan-list" aria-label={title}>
      <h2 className="scan-list__h">{title}</h2>
      <p className="scan-list__sub">{sub}</p>
      {warn && <p className="scan-list__warn">{warn}</p>}
      {list.rows.length === 0 ? (
        <p className="scan-lists__msg">No token passes the floor right now.</p>
      ) : (
        <ol className="scan-list__rows">
          {list.rows.map((r: ListRow) => {
            const chips = rowChips(r, now);
            return (
              <li key={r.address} className="scan-row">
                <button type="button" className="scan-row__pick" onClick={() => onPick(r.address)} aria-label={`Scan ${r.symbol} for ${SCAN_PRICE} $TOPIA`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {r.imageUrl ? <img src={r.imageUrl} alt="" width={32} height={32} className="scan-row__logo" loading="lazy" /> : <span className="scan-row__logo is-empty" aria-hidden>{r.symbol.slice(0, 1)}</span>}
                  <span className="scan-row__id">
                    <b>{r.symbol}</b>
                    <small>
                      {r.name} · <span className="scan__mono">{short(r.address)}</span>
                    </small>
                    {chips.length > 0 && (
                      <span className="scan-row__chips">
                        {chips.map((c) => (
                          <i key={c.id} className={`scan-chip is-${c.level}`}>
                            {c.label}
                          </i>
                        ))}
                      </span>
                    )}
                  </span>
                </button>
                <span className="scan-row__nums">
                  <b className="scan-row__price">{src(r.priceUsd, usdPrice)}</b>
                  <span className={`scan-row__chg ${r.change24h === null ? "" : r.change24h >= 0 ? "is-up" : "is-down"}`}>{src(r.change24h, pctChange)}</span>
                  <small className="scan-row__vol">Vol {src(r.volume24hUsd, usdShort)}</small>
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
