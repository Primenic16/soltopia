# Archived: market weather picture on the CoinGecko strip

Removed 2026-12-13 (owner: the clouds/rain/island weather art is not in the overall theme). It was drawn in code, with no art files. Kept here so it isn't lost. Arnold's one-line weather text under the strip stays.

## Component (was in src/components/play/MarketStrip.tsx)

```tsx
/** The big tile's little island: sky, sea, a palm, and the weather drawn on top. Code only, no art file. */
export function Sky({ weather }: { weather: Weather }) {
  return (
    <svg className={`mstrip__sky is-${weather}`} viewBox="104 0 96 100" preserveAspectRatio="xMaxYMax meet" aria-hidden>
      {weather !== "rainy" && (
        <g className="mstrip__sun">
          <circle cx={weather === "sunny" ? 150 : 162} cy={weather === "sunny" ? 30 : 24} r={weather === "sunny" ? 14 : 11} />
          {weather === "sunny" && [0, 45, 90, 135, 180, 225, 270, 315].map((a) => <rect key={a} x="148.5" y="6" width="3" height="7" rx="1.5" transform={`rotate(${a} 150 30)`} />)}
        </g>
      )}
      {weather !== "sunny" && (
        <g className="mstrip__cloud">
          <path d="M118 46h44a10 10 0 0 0-3-19.6 14 14 0 0 0-26.6-2.6A11 11 0 0 0 118 46z" />
          {weather === "rainy" && <path d="M160 30h26a7 7 0 0 0-2-13.7 9.5 9.5 0 0 0-18-1.8A7.5 7.5 0 0 0 160 30z" />}
        </g>
      )}
      {weather === "rainy" && (
        <g className="mstrip__rain">
          {[124, 134, 144, 154, 166, 176].map((x, i) => (
            <line key={x} x1={x} y1="52" x2={x - 3} y2="60" style={{ animationDelay: `${i * 0.13}s` }} />
          ))}
        </g>
      )}
      <ellipse className="mstrip__sand" cx="168" cy="79" rx="26" ry="7" />
      <path className="mstrip__trunk" d="M170 78q-1-12 4-22" />
      <path className="mstrip__leaf" d="M174 56q-10-4-17 2q8-1 17-2zm0 0q9-6 17-1q-8 0-17 1zm0 0q-3-8 3-13q0 7-3 13z" />
    </svg>
  );
}
```

## Styles (were in src/app/play/kit.css)

```css
/* Market weather: the big tile is a tiny island whose sky follows the market's last 24h (/global). */
.mstrip__tile.is-big { position: relative; overflow: visible; isolation: isolate; }
.mstrip__sky { position: absolute; z-index: -1; right: 0; bottom: 0; height: 100%; width: auto; max-width: 52%; }
.mstrip__tile.is-big:has(.mstrip__sky) { --sky: #d9f1ff; --sea: #8fd8f5; background: linear-gradient(to top, var(--sea) 0 20%, var(--sky) 20%); }
.mstrip__tile.is-big:has(.is-cloudy) { --sky: #e6ebf3; }
.mstrip__tile.is-big:has(.is-rainy) { --sky: #d3d8e6; --sea: #8bb4cf; }
.mstrip__sun { fill: var(--c-sun); stroke: none; }
.mstrip__sun rect { fill: #ffbf1f; }
.mstrip__sky.is-sunny .mstrip__sun { transform-origin: 150px 30px; animation: mstrip-spin 30s linear infinite; }
@keyframes mstrip-spin { to { transform: rotate(360deg); } }
.mstrip__cloud path { fill: #fff; stroke: var(--c-ink); stroke-width: 2; }
.mstrip__sky.is-rainy .mstrip__cloud path { fill: #a9b2c8; }
.mstrip__rain line { stroke: #4f7bd6; stroke-width: 2.5; stroke-linecap: round; animation: mstrip-rain 0.8s linear infinite; }
@keyframes mstrip-rain { from { transform: translateY(-4px); opacity: 0; } 30% { opacity: 1; } to { transform: translateY(10px); opacity: 0; } }
.mstrip__sand { fill: #ffe3a3; stroke: var(--c-ink); stroke-width: 2; }
.mstrip__trunk { fill: none; stroke: #9a6a3c; stroke-width: 3.5; stroke-linecap: round; }
.mstrip__leaf { fill: #2fcf86; stroke: var(--c-ink); stroke-width: 1.5; stroke-linejoin: round; }
@media (prefers-reduced-motion: reduce) { .mstrip__sun, .mstrip__rain line { animation: none !important; } }
```
