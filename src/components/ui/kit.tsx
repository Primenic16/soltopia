"use client";
// Soltopia UI kit components. Styles: src/app/play/kit.css. Rules: docs/ui/STYLE_SYSTEM.md.
// Every screen builds from these; none restyles them locally.
import Link from "next/link";
import { useSyncExternalStore, type CSSProperties, type ReactNode } from "react";

/* ---------- icons: flat, ink-outlined, one 24-unit grid ---------- */
const INK = "#1c1030";
export const Icon = {
  arrow: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M5 12h13M13 6l6 6-6 6" />
    </svg>
  ),
  flame: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M12 2.5c1 3.4 5.5 5.6 5.5 11a5.5 5.5 0 0 1-11 0c0-2.6 1.3-4.2 2.6-5.4.2 1.9 1 3 2.1 3.4C10.5 8.8 11 5.6 12 2.5z" fill="#ff8a3d" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 12.5c.8 1.5 2.4 2.3 2.4 4a2.4 2.4 0 0 1-4.8 0c0-1.3.9-2.5 2.4-4z" fill="#ffd23f" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  ),
  bolt: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M13.5 2 4.5 13.5h6.2L9.8 22l9.7-12.2h-6.4z" fill="#fff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  ),
  lock: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" strokeWidth="2.6" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  crown: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M3.5 8.5 8 12l4-6 4 6 4.5-3.5-2 10h-13z" fill="#ffd23f" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  ),
  // nav icons: drawn with currentColor strokes (styled by .sx-nav__tab)
  home: <path d="M4 11.5 12 4.5l8 7M6.5 10v9.5h4v-5h3v5h4V10" />,
  map: <path d="M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2zM9 4.5v13M15 6.5v13" />,
  rival: <path d="M13 2.5 4.5 14h7l-1 7.5 8.5-11.5h-7z" />,
  sollie: <path d="M12 21c-4.4 0-8-3-8-7.5C4 8 7.6 3 12 3s8 5 8 10.5C20 18 16.4 21 12 21zM9 10h.01M15 10h.01M10 15c1.2.8 2.8.8 4 0" />,
};

/** Sets the current world's colours (--w-main, --w-deep, --w-soft, --w-on) on its subtree. */
export const worldVars = (worldId: string | undefined) => (worldId ? { "data-world": worldId } : {});

/* ---------- card ---------- */
export function Card({ children, tone, href, className = "", world, label }: { children: ReactNode; tone?: "tint" | "dark"; href?: string; className?: string; world?: string; label?: string }) {
  const cls = `sx-card ${tone ? `sx-card--${tone}` : ""} ${className}`;
  return href ? (
    <Link href={href} className={cls} aria-label={label} {...worldVars(world)}>
      {children}
    </Link>
  ) : (
    <section className={cls} aria-label={label} {...worldVars(world)}>
      {children}
    </section>
  );
}

/** The round ink arrow button. Decorative inside a linked card (the card is the link). */
export function GoButton({ size, tone }: { size?: "sm"; tone?: "mint" }) {
  return <span className={`sx-go ${size ? "sx-go--sm" : ""} ${tone ? `sx-go--${tone}` : ""}`} aria-hidden>{Icon.arrow}</span>;
}

/* ---------- hero card ---------- */
export function HeroCard({ world, href, eyebrow, title, art, artAlt = "", children }: { world?: string; href: string; eyebrow: ReactNode; title: ReactNode; art?: string; artAlt?: string; children?: ReactNode }) {
  return (
    <Link href={href} className="sx-hero" {...worldVars(world)}>
      <p className="sx-eyebrow sx-hero__eyebrow">{eyebrow}</p>
      <h2 className="sx-hero__title">{title}</h2>
      <div className="sx-hero__row">
        <GoButton />
        {children}
      </div>
      {art && <img className="sx-hero__art" src={art} alt={artAlt} />}
    </Link>
  );
}

/* ---------- stat tile ---------- */
export function StatTile({ icon, label, value, sub, tone }: { icon: ReactNode; label: string; value: ReactNode; sub?: ReactNode; tone?: "sun" | "mint" | "sky" }) {
  return (
    <div className={`sx-stat ${tone ? `sx-stat--${tone}` : ""}`}>
      <span className="sx-stat__corner">{icon}</span>
      <p className="sx-stat__label">{label}</p>
      <p className="sx-stat__num">{value}</p>
      {sub && <p className="sx-stat__sub">{sub}</p>}
    </div>
  );
}

/* ---------- chip ---------- */
export function Chip({ children, tone, icon }: { children: ReactNode; tone?: "dark" | "world" | "mint" | "sun"; icon?: ReactNode }) {
  return (
    <span className={`sx-chip ${tone ? `sx-chip--${tone}` : ""}`}>
      {icon}
      {children}
    </span>
  );
}

/* ---------- face stack ---------- */
export function FaceStack({ faces, max = 4, size, label }: { faces: { src: string; alt: string; world?: string }[]; max?: number; size?: "lg"; label?: string }) {
  const shown = faces.slice(0, max);
  const more = faces.length - shown.length;
  return (
    <span className="sx-faces" role="group" aria-label={label}>
      {shown.map((f) => (
        <img key={f.src} className={`sx-face ${size ? "sx-face--lg" : ""}`} src={f.src} alt={f.alt} {...worldVars(f.world)} />
      ))}
      {more > 0 && <span className="sx-faces__more">+{more}</span>}
    </span>
  );
}

/* ---------- thin progress bar ---------- */
export function Bar({ value, label }: { value: number; label: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div className="sx-bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <i style={{ width: `${pct}%` }} />
    </div>
  );
}

/* ---------- bar chart ---------- */
export type BarDatum = { key: string; label: string; value: number; highlight?: boolean; faded?: boolean; title: string };
export function BarChart({ data, label, compact }: { data: BarDatum[]; label: string; compact?: boolean }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className={`sx-chart ${compact ? "sx-chart--compact" : ""}`} style={{ "--n": data.length } as CSSProperties} role="img" aria-label={label}>
      {data.map((d) => (
        <div key={d.key} className={`sx-chart__col ${d.highlight ? "is-today" : ""} ${d.faded ? "is-future" : ""}`} title={d.title}>
          <div className="sx-chart__track">
            <div className={`sx-chart__bar ${d.value === 0 ? "is-zero" : ""} ${d.highlight ? "is-today" : ""}`} style={{ height: d.value ? `${Math.max(14, (d.value / max) * 100)}%` : undefined }}>
              {d.value > 0 && <span className="sx-chart__val">{d.value}</span>}
            </div>
          </div>
          <span className="sx-chart__day">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- floating pill nav ---------- */
export type NavTab = { id: string; href: string; label: string; icon: ReactNode; dot?: string };
export function PillNav({ tabs, active }: { tabs: NavTab[]; active: string }) {
  return (
    <nav className="sx-nav" aria-label="Main">
      {tabs.map((t) => (
        <Link key={t.id} href={t.href} className={`sx-nav__tab ${t.id === active ? "is-active" : ""}`} aria-current={t.id === active ? "page" : undefined} title={t.label}>
          <svg viewBox="0 0 24 24" aria-hidden>
            {t.icon}
          </svg>
          <span className="sx-nav__label">{t.label}</span>
          {t.dot && <i className="sx-nav__dot" role="status" aria-label={t.dot} />}
        </Link>
      ))}
    </nav>
  );
}

/* ---------- UI theme: "comic" (default) or "minimal" ----------
   Same components, two looks (kit.css, data-theme on .play). The choice is a per-device
   preference while the owner compares them; storage failing just means comic. */
export type UiTheme = "comic" | "minimal";
const THEME_KEY = "soltopia.uiTheme";
const themeListeners = new Set<() => void>();
function readTheme(): UiTheme {
  try {
    return localStorage.getItem(THEME_KEY) === "minimal" ? "minimal" : "comic";
  } catch {
    return "comic";
  }
}
export function setUiTheme(t: UiTheme) {
  try {
    localStorage.setItem(THEME_KEY, t);
  } catch {
    /* storage blocked: the switch still works until reload */
  }
  current = t;
  themeListeners.forEach((l) => l());
}
let current: UiTheme | null = null;
export function useUiTheme(): UiTheme {
  return useSyncExternalStore(
    (cb) => {
      themeListeners.add(cb);
      return () => themeListeners.delete(cb);
    },
    () => (current ??= readTheme()),
    () => "comic",
  );
}

/** Small Comic / Minimal switch, so the two looks can be compared live. */
export function ThemeToggle() {
  const t = useUiTheme();
  return (
    <div className="sx-theme" role="group" aria-label="Look">
      {(["comic", "minimal"] as const).map((v) => (
        <button key={v} type="button" aria-pressed={t === v} onClick={() => setUiTheme(v)}>
          {v === "comic" ? "Comic" : "Minimal"}
        </button>
      ))}
    </div>
  );
}
