"use client";
// Soltopia UI kit components. Styles: src/app/play/kit.css. Rules: docs/ui/STYLE_SYSTEM.md.
// Every screen builds from these; none restyles them locally.
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

/* ---------- icons: flat, ink-outlined, one 24-unit grid ---------- */
const INK = "#1c1030";
export const Icon = {
  arrow: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M5 12h13M13 6l6 6-6 6" />
    </svg>
  ),
  // Flame and bolt: flat 2D, filled, no ink outline (owner, 2026-12-11).
  flame: (
    <svg viewBox="0 0 24 24" className="icon-solid" aria-hidden>
      <path d="M12 1.8c1.2 3.6 6.6 6 6.6 12.2a6.6 6.6 0 0 1-13.2 0c0-3 1.5-4.9 3-6.3.3 2.1 1.2 3.4 2.4 3.9C10.3 8.3 10.8 5.1 12 1.8z" fill="#ff5a36" />
      <path d="M12.2 7.6c.9 2.6 4.6 4.3 4.6 8.1a4.8 4.8 0 0 1-9.6 0c0-2 1-3.3 2.1-4.2.3 1.3.9 2.1 1.7 2.4-.3-2.3.1-4.4 1.2-6.3z" fill="#ff9a1f" />
      <path d="M12 12.6c.7 1.5 2.5 2.3 2.5 4.2a2.5 2.5 0 0 1-5 0c0-1.4.9-2.7 2.5-4.2z" fill="#ffd84a" />
    </svg>
  ),
  bolt: (
    <svg viewBox="0 0 24 24" className="icon-solid" aria-hidden>
      <path d="M13.8 1.5 4 13.8h6.6L9.5 22.5 20 9.6h-6.8z" fill="#ffb81c" />
      <path d="M13.8 1.5 4 13.8h6.6l3.2-4.2z" fill="#ffe066" />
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
  up: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  target: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="9" fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx="12" cy="12" r="5" fill="#ff7eb6" stroke={INK} strokeWidth="2" />
      <circle cx="12" cy="12" r="1.6" fill={INK} />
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

/** One word on a highlighter stripe (hero titles, the welcome card). */
export function Highlight({ children }: { children: ReactNode }) {
  return <mark className="sx-hl">{children}</mark>;
}

/** Dark "Start" pill with an arrow disc. Decorative inside a linked card (the card is the link). */
export function CtaPill({ children }: { children: ReactNode }) {
  return (
    <span className="sx-cta" aria-hidden>
      {children}
      <span className="sx-cta__icon">{Icon.arrow}</span>
    </span>
  );
}

/* ---------- hero card ---------- */
export function HeroCard({ world, href, eyebrow, title, cta, art, artAlt = "", children }: { world?: string; href: string; eyebrow: ReactNode; title: ReactNode; cta: string; art?: string; artAlt?: string; children?: ReactNode }) {
  return (
    <Link href={href} className="sx-hero" aria-label={`${cta}: ${typeof title === "string" ? title : eyebrow}`} {...worldVars(world)}>
      <p className="sx-eyebrow sx-hero__eyebrow">{eyebrow}</p>
      <h2 className="sx-hero__title">{title}</h2>
      <div className="sx-hero__row">
        <CtaPill>{cta}</CtaPill>
        {children}
      </div>
      {art && <img className="sx-hero__art" src={art} alt={artAlt} />}
    </Link>
  );
}

/* ---------- stat tile ---------- */
export function StatTile({ icon, label, value, unit, sub, tone, href }: { icon: ReactNode; label: string; value: ReactNode; unit?: string; sub?: ReactNode; tone?: "sun" | "mint" | "sky" | "lilac"; href?: string }) {
  const body = (
    <>
      <span className="sx-stat__corner">{icon}</span>
      {href && <span className="sx-stat__go" aria-hidden>{Icon.up}</span>}
      <p className="sx-stat__label">{label}</p>
      <p className="sx-stat__num">
        {value}
        {unit && <small className="sx-stat__unit">{unit}</small>}
      </p>
      {sub && <p className="sx-stat__sub">{sub}</p>}
    </>
  );
  const cls = `sx-stat ${tone ? `sx-stat--${tone}` : ""}`;
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/* ---------- progress slider: gradient track with a round knob ---------- */
export function Slider({ value, label }: { value: number; label: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div className="sx-slider" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} style={{ "--v": `${pct}%` } as CSSProperties}>
      <i className="sx-slider__fill" />
      <i className="sx-slider__knob" />
    </div>
  );
}

/* ---------- activity card: tinted art panel, title, big number, corner go-button ---------- */
export function ActivityCard({ href, world, art, kicker, title, value, unit, children, locked, label }: { href?: string; world?: string; art?: string; kicker?: ReactNode; title: ReactNode; value: ReactNode; unit?: ReactNode; children?: ReactNode; locked?: boolean; label: string }) {
  const body = (
    <>
      <span className="sx-act__panel">{art && <img src={art} alt="" />}{locked && <span className="sx-act__lock">{Icon.lock}</span>}</span>
      <span className="sx-act__body">
        {kicker && <span className="sx-act__kicker">{kicker}</span>}
        <span className="sx-act__title">{title}</span>
        <span className="sx-act__num">
          {value}
          {unit && <small>{unit}</small>}
        </span>
        {children}
      </span>
      {!locked && <span className="sx-act__go" aria-hidden>{Icon.up}</span>}
    </>
  );
  const cls = `sx-act ${locked ? "is-locked" : ""}`;
  return href ? (
    <Link href={href} className={cls} aria-label={label} {...worldVars(world)}>
      {body}
    </Link>
  ) : (
    <div className={cls} role="group" aria-label={label} {...worldVars(world)}>
      {body}
    </div>
  );
}

/* ---------- swipe-style pill button and round back button ---------- */
export function SwipeButton({ children, icon, onClick, disabled }: { children: ReactNode; icon?: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="sx-swipe" onClick={onClick} disabled={disabled}>
      <span className="sx-swipe__icon">{icon ?? Icon.arrow}</span>
      <span className="sx-swipe__label">{children}</span>
      <span className="sx-swipe__chev" aria-hidden>
        <i /> <i /> <i />
      </span>
    </button>
  );
}
export function RoundBack({ onClick, label = "Back" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" className="sx-back" onClick={onClick} aria-label={label}>
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M15 5l-7 7 7 7" />
      </svg>
    </button>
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
/** The bar that gets the tooltip in the calm look: today if it has a value, else the best day. */
const tipIndex = (data: BarDatum[]) => {
  const t = data.findIndex((d) => d.highlight && d.value > 0);
  if (t >= 0) return t;
  const max = Math.max(0, ...data.map((d) => d.value));
  return max > 0 ? data.findIndex((d) => d.value === max) : -1;
};
export function BarChart({ data, label, compact }: { data: BarDatum[]; label: string; compact?: boolean }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const tip = tipIndex(data);
  return (
    <div className={`sx-chart ${compact ? "sx-chart--compact" : ""}`} style={{ "--n": data.length } as CSSProperties} role="img" aria-label={label}>
      {data.map((d, i) => (
        <div key={d.key} className={`sx-chart__col ${d.highlight ? "is-today" : ""} ${d.faded ? "is-future" : ""} ${i === tip ? "has-tip" : ""}`} title={d.title}>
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

/* ---------- look switch: Minimal / Comic ----------
   Pure UI: the caller saves the choice (it lives in the player's profile). */

/** Arrow disc at the end of a big button. Shown in Minimal only (CSS hides it in Comic). */
export function NextArrow() {
  return (
    <span className="sx-next" aria-hidden>
      {Icon.arrow}
    </span>
  );
}

/** Puts the title's last word on a highlighter stripe. */
export function HighlightLast({ text }: { text: string }) {
  const i = text.trimEnd().lastIndexOf(" ");
  if (i < 0) return <Highlight>{text}</Highlight>;
  return (
    <>
      {text.slice(0, i + 1)}
      <Highlight>{text.slice(i + 1)}</Highlight>
    </>
  );
}
