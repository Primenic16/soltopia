"use client";
// Arnold's Big Screen (owner 2026-12-14: "make it work like the CoinGecko app"). Free: market tabs
// (Top, Trending, Gainers, Most traded, New) for coins or Solana tokens, and a free info card for any
// coin or token (price, chart, market cap, volume). Paid: the "Full check" on that card, 20 $TOPIA,
// charged only after a check that came back. Live CoinGecko data only. Facts, never advice.
// Entry points: the Map landmark (ScannerCard) and Arnold's Desk.
import "./scanner.css";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { CampaignIndex } from "@/lib/campaign/types";
import { api } from "@/lib/api";
import { progression } from "@/lib/progressionStore";
import { EARN_RULES, readTopia } from "@/lib/topia";
import { addressKind, ageText, checkAddress, NETWORKS, SCAN_PRICE, scanThenCharge, usdPrice, usdShort, type ScanNetwork, type ScanOutcome, type ScanResponse, type ScanResult } from "@/lib/scanner/scan";
import { COIN_RANGES, TOKEN_RANGES, type ChartRange, type CoinCheck, type CoinCheckResponse, type InfoCard } from "@/lib/scanner/info";
import { marketChips, TAB_NOTE, TABS, type MarketKind, type MarketRow, type MarketTab, type MarketTabData } from "@/lib/scanner/market";
import { pctChange } from "@/lib/scanner/lists";
import { dexName } from "@/lib/market/onchain";
import { ArtSlot, TactileButton } from "@/components/ui";
import { ARNOLD } from "@/content/arnold";
import { CoinGeckoCredit } from "./CoinGecko";
import { LiveSource } from "./LiveSource";
import { Hud, PlayShell } from "./PlayShell";

/** A well-known token to try (Jupiter's JUP on Solana). Only fills the box; looking it up is free. */
const EXAMPLE = { label: "JUP on Solana", address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", network: "solana" as ScanNetwork };

type Target = { type: "coin"; id: string } | { type: "token"; network: ScanNetwork; address: string };
type Full = { kind: "idle" } | { kind: "confirm" } | { kind: "checking" } | ScanOutcome<ScanResult> | ScanOutcome<CoinCheck>;
type Open = { target: Target; range: ChartRange; card: InfoCard | null; loading: boolean; error: string | null; full: Full };

const short = (a: string) => (a.length > 14 ? `${a.slice(0, 6)}…${a.slice(-5)}` : a);
const netLabel = (n: string | null) => NETWORKS.find((x) => x.id === n)?.label ?? "Solana";
/** Colour class for a % change: mint up, coral down, plain ink when it rounds to 0.0%. */
const dir = (v: number | null) => (v === null || Math.abs(v) < 0.05 ? "" : v > 0 ? "is-up" : "is-down");
const RANGE_LABEL: Record<ChartRange, string> = { "1d": "1D", "7d": "7D", "30d": "30D", "1y": "1Y" };
const RANGE_WORDS: Record<ChartRange, string> = { "1d": "24 hours", "7d": "7 days", "30d": "30 days", "1y": "year" };
const big = (n: number) => (n >= 1e12 ? `${(n / 1e12).toFixed(2)}T` : n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : Math.round(n).toLocaleString("en-US"));

function infoUrl(t: Target, range: ChartRange) {
  return t.type === "coin" ? `/api/scan/info?type=coin&id=${encodeURIComponent(t.id)}&range=${range}` : `/api/scan/info?type=token&network=${t.network}&address=${encodeURIComponent(t.address)}&range=${range}`;
}

const sameTarget = (a: Target, b: Target) => (a.type === "coin" ? b.type === "coin" && a.id === b.id : b.type === "token" && a.address === b.address && a.network === b.network);

export function ScannerScreen({ campaign }: { campaign: CampaignIndex }) {
  const [address, setAddress] = useState("");
  const [network, setNetwork] = useState<ScanNetwork>("solana");
  const [inputError, setInputError] = useState<string | null>(null);
  const [open, setOpen] = useState<Open | null>(null);
  const reqId = useRef(0);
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

  /** Load the free info card (or a new chart range on it). The latest request wins. */
  const load = useCallback(async (target: Target, range: ChartRange, keepFull?: Full) => {
    const id = ++reqId.current;
    setOpen((o) => ({ target, range, card: o && sameTarget(o.target, target) ? o.card : null, loading: true, error: null, full: keepFull ?? { kind: "idle" } }));
    try {
      const res = await fetch(api(infoUrl(target, range)), { cache: "no-store" });
      const body = await res.json();
      if (id !== reqId.current) return;
      if (!res.ok) throw new Error(typeof body?.error === "string" ? body.error : "Arnold's screen lost the signal to CoinGecko.");
      setOpen((o) => (o ? { ...o, card: body as InfoCard, loading: false } : o));
    } catch (e) {
      if (id !== reqId.current) return;
      setOpen((o) => (o ? { ...o, loading: false, error: e instanceof Error ? e.message : "Arnold's screen lost the signal to CoinGecko." } : o));
    }
  }, []);

  const pick = (t: Target) => {
    void load(t, "7d");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const lookUp = () => {
    const c = checkAddress(address, network);
    if (!c.ok) return setInputError(c.error);
    pick({ type: "token", network: c.network, address: c.address });
  };

  const close = () => {
    reqId.current++;
    setOpen(null);
  };

  const setFull = (full: Full) => setOpen((o) => (o ? { ...o, full } : o));

  const runFull = async (card: InfoCard) => {
    if (busy.current) return;
    busy.current = true;
    setFull({ kind: "checking" });
    const charge = () => progression.payScan(SCAN_PRICE);
    const outcome =
      card.type === "coin"
        ? await scanThenCharge<CoinCheck>(async () => (await (await fetch(api(`/api/scan/coin?id=${encodeURIComponent(card.id)}`), { cache: "no-store" })).json()) as CoinCheckResponse, charge)
        : await scanThenCharge<ScanResult>(async () => (await (await fetch(api(`/api/scan?network=${card.network ?? "solana"}&address=${encodeURIComponent(card.id)}`), { cache: "no-store" })).json()) as ScanResponse, charge);
    busy.current = false;
    setFull(outcome);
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
                    <span className="scan__live" aria-hidden /> LIVE · {open ? (open.target.type === "coin" ? "Coin" : "Token") : "Market"}
                    {open && (
                      <button type="button" className="scan__close" onClick={close}>
                        ← Back
                      </button>
                    )}
                  </p>
                  {!open ? (
                    <p className="scan__msg">Tap any coin below, or paste a token&apos;s address. Looking is free. A Full check costs {SCAN_PRICE} $TOPIA.</p>
                  ) : !open.card ? (
                    open.error ? (
                      <p className="scan__error" role="alert">
                        {open.error}
                      </p>
                    ) : (
                      <p className="scan__msg">Arnold is reading the chain…</p>
                    )
                  ) : (
                    <Card
                      card={open.card}
                      range={open.range}
                      loading={open.loading}
                      error={open.error}
                      onRange={(r) => void load(open.target, r, open.full)}
                      full={open.full}
                      broke={broke}
                      onAsk={() => setFull({ kind: "confirm" })}
                      onCancel={() => setFull({ kind: "idle" })}
                      onRun={() => open.card && void runFull(open.card)}
                    />
                  )}
                </div>
                <div className="scan__legs" aria-hidden>
                  <i />
                  <i />
                </div>
              </div>

              {open ? (
                <>
                  {broke && open.card && open.full.kind !== "ok" && <EarnBox need={SCAN_PRICE - balance} />}
                  <TactileButton big tone="primary" className="scan__again" onClick={close}>
                    Back to the market
                  </TactileButton>
                </>
              ) : (
                <>
                  <div className="scan__form">
                    <div className="scan__nets" role="radiogroup" aria-label="Network">
                      {NETWORKS.map((n) => (
                        <button key={n.id} type="button" role="radio" aria-checked={network === n.id} className={network === n.id ? "is-on" : ""} onClick={() => (setNetwork(n.id), setInputError(null))}>
                          {n.label}
                        </button>
                      ))}
                    </div>
                    <label className="scan__label" htmlFor="scan-ca">
                      Token contract address
                    </label>
                    <div className="scan__input">
                      <input
                        id="scan-ca"
                        value={address}
                        onChange={(e) => onType(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && lookUp()}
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
                    <TactileButton big tone="primary" onClick={lookUp} disabled={!address.trim()}>
                      Look it up (free)
                    </TactileButton>
                  </div>
                  <Market onPick={pick} />
                </>
              )}

              <div className="scan__arnold">
                <ArtSlot id={ARNOLD.art} className="scan__gecko" alt="Arnold the gecko" />
                <p className="scan__bubble">
                  <b>Arnold</b>
                  {arnoldLine(open)}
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

/** Arnold's one line: counts red flags after a Full check, never a call. */
function arnoldLine(open: Open | null): string {
  if (!open) return "I read the chain, I never guess. Every number on my screen comes straight from CoinGecko.";
  if (open.full.kind !== "ok") return "Prices move both ways. The Full check shows what a price can't: who holds it, how it trades, and any red flags.";
  const flags = open.full.result.flags;
  const bad = flags.filter((f) => f.level === "bad").length;
  const sym = open.full.result.symbol;
  if (bad === 0) return `No red flags on ${sym} today. Still: facts, not a promise.`;
  return `${bad} red flag${bad === 1 ? "" : "s"} on ${sym}. Read each one before you trust anything you hear about it.`;
}

function EarnBox({ need }: { need: number }) {
  return (
    <div className="scan__broke">
      <p>
        <b>A Full check needs {need} more $TOPIA.</b> Earn it by playing:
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
  );
}

/* ---------------- the free info card ---------------- */

type CardProps = {
  card: InfoCard;
  range: ChartRange;
  loading: boolean;
  error: string | null;
  onRange: (r: ChartRange) => void;
  full: Full;
  broke: boolean;
  onAsk: () => void;
  onCancel: () => void;
  onRun: () => void;
};

function Card(props: CardProps) {
  const { card: c, range, loading, error, onRange, full } = props;
  const at = c.fetchedAt;
  const na = <span className="scan__na">not available</span>;
  const src = (v: number | null, f: (n: number) => string, endpoint = c.endpoints.main) => (v === null ? na : <LiveSource endpoint={endpoint} fetchedAt={at}>{f(v)}</LiveSource>);
  const ranges = c.type === "coin" ? COIN_RANGES : TOKEN_RANGES;
  const nums =
    c.type === "coin"
      ? [
          { label: "Market cap", v: src(c.marketCapUsd, usdShort), sub: c.rank !== null ? `rank #${c.rank} on CoinGecko` : "rank not available" },
          { label: "24h volume", v: src(c.volume24hUsd, usdShort), sub: "traded today" },
          { label: "FDV", v: src(c.fdvUsd, usdShort), sub: "if every coin existed" },
          { label: "24h low", v: src(c.low24hUsd, usdPrice), sub: c.high24hUsd !== null ? `high ${usdPrice(c.high24hUsd)}` : "high not available" },
        ]
      : [
          { label: "Liquidity", v: src(c.liquidityUsd, usdShort), sub: "money in its pools" },
          { label: "24h volume", v: src(c.volume24hUsd, usdShort), sub: "traded today" },
          c.marketCapUsd !== null ? { label: "Market cap", v: src(c.marketCapUsd, usdShort), sub: c.fdvUsd !== null ? `FDV ${usdShort(c.fdvUsd)}` : "FDV not available" } : { label: "FDV", v: src(c.fdvUsd, usdShort), sub: "market cap not available" },
          { label: "Network", v: <span>{netLabel(c.network)}</span>, sub: short(c.id) },
        ];
  return (
    <div className="scan__result">
      <div className="scan__head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {c.imageUrl ? <img className="scan__logo" src={c.imageUrl} alt="" width={44} height={44} /> : <span className="scan__logo is-empty" aria-hidden>{c.symbol.slice(0, 1)}</span>}
        <div className="scan__id">
          <b className="scan__sym">{c.symbol}</b>
          <span className="scan__name">
            {c.name} · <i className="scan__type">{c.type === "coin" ? "Coin" : `${netLabel(c.network)} token`}</i>
          </span>
          {c.type === "token" && <span className="scan__mono scan__addr">{short(c.id)}</span>}
        </div>
      </div>

      <div className="scan__pricerow">
        <p className="scan__price">{src(c.priceUsd, usdPrice)}</p>
        {c.change24h !== null && (
          <p className={`scan__chg ${dir(c.change24h)}`}>
            <LiveSource endpoint={c.endpoints.main} fetchedAt={at}>
              {c.change24h >= 0 ? "▲ " : "▼ "}
              {pctChange(c.change24h)}
            </LiveSource>
            <small>{c.changeNote}</small>
          </p>
        )}
      </div>

      <div className="scan__ranges" role="radiogroup" aria-label="Chart range">
        {ranges.map((r) => (
          <button key={r} type="button" role="radio" aria-checked={range === r} className={range === r ? "is-on" : ""} onClick={() => onRange(r)} disabled={loading}>
            {RANGE_LABEL[r]}
          </button>
        ))}
      </div>
      {error && <p className="scan__error">{error}</p>}
      {c.chart && c.chart.range === range ? (
        <PriceChart points={c.chart.points} note={c.chart.note} words={RANGE_WORDS[range]} symbol={c.symbol} endpoint={c.endpoints.chart ?? c.endpoints.main} fetchedAt={at} dim={loading} />
      ) : (
        <p className="scan__nochart">{loading ? "Drawing the chart…" : "Chart not available for this one."}</p>
      )}

      <ul className="scan__nums">
        {nums.map((b) => (
          <li key={b.label}>
            <span className="scan__k">{b.label}</span>
            <b className="scan__v">{b.v}</b>
            <span className="scan__s">{b.sub}</span>
          </li>
        ))}
      </ul>

      <FullCheck {...props} />
      {full.kind !== "ok" && <CoinGeckoCredit live lead="Data:" coin={c.coingeckoId ?? undefined} extra={new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} />}
    </div>
  );
}

const CW = 320;
const CH = 120;
const PAD = 6;

function PriceChart({ points, note, words, symbol, endpoint, fetchedAt, dim }: { points: [number, number][]; note: string; words: string; symbol: string; endpoint: string; fetchedAt: string; dim: boolean }) {
  const v = points.map((p) => p[1]);
  const lo = Math.min(...v);
  const hi = Math.max(...v);
  const span = hi - lo || hi * 0.001 || 1;
  const x = (i: number) => PAD + (i / (v.length - 1)) * (CW - 2 * PAD);
  const y = (n: number) => PAD + (1 - (n - lo) / span) * (CH - 2 * PAD);
  const pts = v.map((n, i) => `${x(i).toFixed(1)},${y(n).toFixed(1)}`).join(" ");
  const ch = ((v[v.length - 1] - v[0]) / v[0]) * 100;
  const up = ch >= 0;
  return (
    <figure className={`scan__chart ${up ? "is-up" : "is-down"}${dim ? " is-dim" : ""}`}>
      <figcaption className={up ? "is-up" : "is-down"}>
        <LiveSource endpoint={endpoint} fetchedAt={fetchedAt}>
          {up ? "▲ " : "▼ "}
          {pctChange(ch)}
        </LiveSource>{" "}
        <span>over the last {words}</span>
      </figcaption>
      <svg viewBox={`0 0 ${CW} ${CH}`} role="img" aria-label={`${symbol} price over the last ${words}: ${up ? "up" : "down"} ${Math.abs(ch).toFixed(1)}%`}>
        <defs>
          <linearGradient id="scan-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" className="scan__stop" stopOpacity="0.45" />
            <stop offset="1" className="scan__stop" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={`${x(0)},${CH - PAD} ${pts} ${x(v.length - 1)},${CH - PAD}`} fill="url(#scan-fill)" />
        <polyline className="scan__line" points={pts} fill="none" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <p className="scan__range">
        <span>Low {usdPrice(lo)}</span>
        <span>High {usdPrice(hi)}</span>
      </p>
      <p className="scan__pool">{note} · the past, not a forecast</p>
    </figure>
  );
}

/* ---------------- the paid Full check ---------------- */

function FullCheck({ card, full, broke, onAsk, onCancel, onRun }: CardProps) {
  if (full.kind === "ok") {
    return "holderSplit" in full.result ? <TokenCheck r={full.result} charged={full.charged} /> : <CoinCheckView r={full.result as CoinCheck} charged={full.charged} />;
  }
  const what = card.type === "coin" ? "supply, all-time high, rank, how it trades, exchanges and categories" : "a red-flag checklist, who holds it, and its biggest pools";
  return (
    <div className="scan__full">
      <h2 className="scan__h">Full check</h2>
      {full.kind === "checking" ? (
        <p className="scan__msg">Arnold is checking {card.symbol}…</p>
      ) : full.kind === "confirm" ? (
        <>
          <p className="scan__msg">
            Run a Full check on <b>{card.symbol}</b> for <b>{SCAN_PRICE} $TOPIA</b>?
          </p>
          <p className="scan__small">You only pay if the check comes back.</p>
          <div className="scan__row">
            <TactileButton tone="mint" big onClick={onRun}>
              Pay {SCAN_PRICE} and check
            </TactileButton>
            <TactileButton tone="ghost" onClick={onCancel}>
              Cancel
            </TactileButton>
          </div>
        </>
      ) : (
        <>
          {full.kind === "error" && (
            <p className="scan__error" role="alert">
              {full.message} Nothing was charged.
            </p>
          )}
          {full.kind === "broke" && (
            <p className="scan__error" role="alert">
              The check came back, but your balance dropped below {SCAN_PRICE} $TOPIA, so nothing was charged.
            </p>
          )}
          <p className="scan__small">Adds {what}.</p>
          <TactileButton big tone="primary" onClick={onAsk} disabled={broke}>
            Full check · {SCAN_PRICE} $TOPIA
          </TactileButton>
          {broke && <p className="scan__small">Not enough $TOPIA yet. See how to earn it below the screen.</p>}
        </>
      )}
    </div>
  );
}

function Flags({ flags, endpoint, at }: { flags: ScanResult["flags"]; endpoint: string; at: string }) {
  return (
    <>
      <ul className="scan__flags">
        {flags.map((f) => (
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
      <LiveSource variant="chip" endpoint={endpoint} fetchedAt={at} className="scan__src">
        Checklist data
      </LiveSource>
    </>
  );
}

/** Holder split: brand colours only (coral, sun, mint, soft purple). */
const SPLIT_COLORS = ["var(--coral)", "var(--sun)", "var(--mint)", "var(--purple-soft)"];

function TokenCheck({ r, charged }: { r: ScanResult; charged: number }) {
  const at = r.fetchedAt;
  const na = <span className="scan__na">not available</span>;
  return (
    <div className="scan__full is-done">
      <h2 className="scan__h">
        Full check <small className="scan__hsub">paid {charged} $TOPIA</small>
      </h2>
      <Flags flags={r.flags} endpoint={r.endpoints.info} at={at} />

      <h2 className="scan__h">Who holds it</h2>
      {r.holderSplit.length > 0 ? (
        <>
          <div className="scan__split" role="img" aria-label={r.holderSplit.map((s) => `${s.label} ${s.pct.toFixed(1)}%`).join(", ")}>
            {r.holderSplit.map((s, i) => (
              <i key={s.label} style={{ width: `${Math.max(0, s.pct)}%`, background: SPLIT_COLORS[i % SPLIT_COLORS.length] }} />
            ))}
          </div>
          <ul className="scan__legend">
            {r.holderSplit.map((s, i) => (
              <li key={s.label}>
                <i style={{ background: SPLIT_COLORS[i % SPLIT_COLORS.length] }} aria-hidden /> {s.label}{" "}
                <b>
                  <LiveSource endpoint={r.endpoints.info} fetchedAt={at}>
                    {s.pct.toFixed(1)}%
                  </LiveSource>
                </b>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="scan__small">Holder breakdown not available.</p>
      )}
      <ul className="scan__facts2">
        <li>
          <span>Wallets holding it</span> <b>{r.holders === null ? na : <LiveSource endpoint={r.endpoints.info} fetchedAt={at}>{r.holders.toLocaleString("en-US")}</LiveSource>}</b>
        </li>
        <li>
          <span>Creator&apos;s wallet holds</span> <b>{r.devHoldingPct === null ? na : <LiveSource endpoint={r.endpoints.info} fetchedAt={at}>{`${r.devHoldingPct.toFixed(1)}%`}</LiveSource>}</b>
        </li>
        <li>
          <span>Info checked by GeckoTerminal</span> <b>{r.verified === null ? na : r.verified ? "Yes" : "No"}</b>
        </li>
        <li>
          <span>Trading since</span> <b>{r.firstPoolAt ? `${ageText((Date.parse(at) - Date.parse(r.firstPoolAt)) / 86_400_000)} ago` : na}</b>
        </li>
      </ul>
      {(r.website || r.twitter) && (
        <p className="scan__links">
          {r.website && (
            <a href={r.website} target="_blank" rel="noopener noreferrer nofollow">
              Website ↗
            </a>
          )}
          {r.twitter && (
            <a href={`https://x.com/${r.twitter}`} target="_blank" rel="noopener noreferrer nofollow">
              @{r.twitter} ↗
            </a>
          )}
          <small>Links the token lists about itself. Arnold hasn&apos;t checked them.</small>
        </p>
      )}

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
      <CoinGeckoCredit live lead="Data:" coin={r.coingeckoId ?? undefined} extra={`onchain data, ${new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`} />
    </div>
  );
}

function CoinCheckView({ r, charged }: { r: CoinCheck; charged: number }) {
  const at = r.fetchedAt;
  const na = <span className="scan__na">not available</span>;
  const c = (v: number | null, f: (n: number) => string, endpoint = r.endpoints.coin) => (v === null ? na : <LiveSource endpoint={endpoint} fetchedAt={at}>{f(v)}</LiveSource>);
  const coins = (n: number) => `${big(n)} ${r.symbol}`;
  const rows: { k: string; v: ReactNode; sub?: string }[] = [
    { k: "Market-cap rank", v: c(r.rank, (n) => `#${n}`) },
    { k: "Coins out there now", v: c(r.circulating, coins) },
    { k: "Total made so far", v: c(r.total, coins) },
    { k: "Most there can ever be", v: r.maxInfinite ? <span>No limit</span> : c(r.max, coins) },
    { k: "All-time high", v: c(r.athUsd, usdPrice), sub: r.athDate ? `on ${new Date(r.athDate).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}` : undefined },
    { k: "Price vs all-time high", v: c(r.athChangePct, pctChange) },
    { k: "Traded today vs its size", v: c(r.volToMcapPct, (n) => `${n.toFixed(1)}%`), sub: "24h volume ÷ market cap" },
    { k: "Exchanges", v: c(r.exchanges, (n) => String(n), r.endpoints.tickers), sub: r.markets !== null ? `in its top ${r.markets} markets` : undefined },
  ];
  return (
    <div className="scan__full is-done">
      <h2 className="scan__h">
        Full check <small className="scan__hsub">paid {charged} $TOPIA</small>
      </h2>
      <Flags flags={r.flags} endpoint={r.endpoints.coin} at={at} />
      <h2 className="scan__h">The numbers</h2>
      <ul className="scan__facts2">
        {rows.map((x) => (
          <li key={x.k}>
            <span>
              {x.k}
              {x.sub && <small>{x.sub}</small>}
            </span>{" "}
            <b>{x.v}</b>
          </li>
        ))}
      </ul>
      <h2 className="scan__h">Categories</h2>
      {r.categories.length ? (
        <p className="scan__cats">
          {r.categories.map((cat) => (
            <i key={cat}>{cat}</i>
          ))}
        </p>
      ) : (
        <p className="scan__small">Categories not available.</p>
      )}
      {r.homepage && (
        <p className="scan__links">
          <a href={r.homepage} target="_blank" rel="noopener noreferrer nofollow">
            Website ↗
          </a>
          <small>The coin&apos;s own site, as listed on CoinGecko.</small>
        </p>
      )}
      <CoinGeckoCredit live lead="Data:" coin={r.id} extra={new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} />
    </div>
  );
}

/* ---------------- the free market tabs ---------------- */

type TabState = { status: "loading" } | { status: "error" } | { status: "ready"; data: MarketTabData };

function Market({ onPick }: { onPick: (t: Target) => void }) {
  const [kind, setKind] = useState<MarketKind>("coins");
  const [tab, setTab] = useState<MarketTab>("top");
  const [state, setState] = useState<TabState>({ status: "loading" });
  useEffect(() => {
    let live = true;
    setState({ status: "loading" });
    fetch(api(`/api/scan/market?tab=${tab}&kind=${kind}`), { cache: "no-store" })
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok) throw new Error();
        return body as MarketTabData;
      })
      .then((data) => live && setState({ status: "ready", data }))
      .catch(() => live && setState({ status: "error" }));
    return () => {
      live = false;
    };
  }, [tab, kind]);

  return (
    <section className="scan-mk" aria-label="Market">
      <div className="scan-mk__top">
        <h2 className="scan-list__h">Market</h2>
        <div className="scan-mk__switch" role="radiogroup" aria-label="Coins or Solana tokens">
          {(["coins", "tokens"] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} className={kind === k ? "is-on" : ""} onClick={() => setKind(k)}>
              {k === "coins" ? "Coins" : "Solana tokens"}
            </button>
          ))}
        </div>
      </div>
      <div className="scan-mk__tabs" role="tablist" aria-label="Lists">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? "is-on" : ""} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <p className="scan-list__sub">{TAB_NOTE[kind][tab]}</p>
      {tab === "gainers" && <p className="scan-list__warn">Big jumps often fall just as fast. Facts, not advice.</p>}
      {state.status === "loading" ? (
        <p className="scan-lists__msg">Loading…</p>
      ) : state.status === "error" ? (
        <p className="scan-lists__msg">This list can&apos;t reach CoinGecko right now. Arnold never fills the gap with made-up numbers.</p>
      ) : state.data.rows.length === 0 ? (
        <p className="scan-lists__msg">Nothing passes the safety floor right now.</p>
      ) : (
        <ol className="scan-list__rows">
          {state.data.rows.map((r) => (
            <Row key={`${r.type}:${r.id}`} r={r} data={state.data} showVol={tab === "volume"} onPick={onPick} />
          ))}
        </ol>
      )}
      <p className="scan-lists__floor">Free to look. Tap one for its free card; the Full check there is {SCAN_PRICE} $TOPIA.</p>
    </section>
  );
}

function Row({ r, data, showVol, onPick }: { r: MarketRow; data: MarketTabData; showVol: boolean; onPick: (t: Target) => void }) {
  const chips = marketChips(r, Date.parse(data.fetchedAt));
  const na = <span className="scan__na">n/a</span>;
  const src = (v: number | null, text: (n: number) => string) => (v === null ? na : <LiveSource endpoint={data.endpoint} fetchedAt={data.fetchedAt}>{text(v)}</LiveSource>);
  const target: Target = r.type === "coin" ? { type: "coin", id: r.id } : { type: "token", network: "solana", address: r.id };
  return (
    <li className="scan-row">
      <button type="button" className="scan-row__pick" onClick={() => onPick(target)} aria-label={`Open ${r.symbol}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {r.imageUrl ? <img src={r.imageUrl} alt="" width={32} height={32} className="scan-row__logo" loading="lazy" /> : <span className="scan-row__logo is-empty" aria-hidden>{r.symbol.slice(0, 1)}</span>}
        <span className="scan-row__id">
          <b>{r.symbol}</b>
          <small>
            {r.rank !== null && <>#{r.rank} · </>}
            {r.name}
            {r.type === "token" && (
              <>
                {" "}
                · <span className="scan__mono">{short(r.id)}</span>
              </>
            )}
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
        {r.spark && r.spark.length > 1 ? <Spark v={r.spark} /> : <span aria-hidden />}
      </button>
      <span className="scan-row__nums">
        <b className="scan-row__price">{src(r.priceUsd, usdPrice)}</b>
        <span className={`scan-row__chg ${dir(r.change24h)}`}>{src(r.change24h, pctChange)}</span>
        {showVol && <small className="scan-row__vol">Vol {src(r.volume24hUsd, usdShort)}</small>}
      </span>
    </li>
  );
}

/** A tiny 7-day price line (coins only; it comes free with /coins/markets). */
function Spark({ v }: { v: number[] }) {
  const lo = Math.min(...v);
  const hi = Math.max(...v);
  const span = hi - lo || 1;
  const pts = v.map((n, i) => `${((i / (v.length - 1)) * 56).toFixed(1)},${(2 + (1 - (n - lo) / span) * 20).toFixed(1)}`).join(" ");
  const up = v[v.length - 1] >= v[0];
  return (
    <svg className={`scan-row__spark ${up ? "is-up" : "is-down"}`} viewBox="0 0 56 24" aria-hidden>
      <polyline points={pts} fill="none" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** The Map landmark: a big screen on the island that opens the scanner. */
export function ScannerCard() {
  return (
    <Link href="/play/scanner" className="scan-card">
      <span className="scan-card__screen" aria-hidden>
        <i>LIVE</i>
        <svg viewBox="0 0 120 40">
          <polyline points="2,30 18,26 30,32 44,18 58,22 72,10 86,16 100,6 118,12" fill="none" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      </span>
      <span className="scan-card__text">
        <span className="scan-card__tag">Landmark</span>
        <b className="scan-card__title">Arnold&apos;s Big Screen</b>
        <span className="scan-card__sub">Live coin and token prices, free · Full check {SCAN_PRICE} $TOPIA</span>
      </span>
      <span className="scan-card__go" aria-hidden>
        Open
      </span>
    </Link>
  );
}
