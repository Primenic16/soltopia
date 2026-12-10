// Archived 2026-12-10: the Minimal/Comic "Look" switch. The owner dropped Comic ("go full non-comic").
// Was exported from src/components/ui/kit.tsx and used on Home and My Sollie.
export type UiTheme = "minimal" | "comic";
export function ThemeToggle({ value, onChange, size }: { value: UiTheme; onChange: (t: UiTheme) => void; size?: "lg" }) {
  return (
    <div className={`sx-theme ${size ? "sx-theme--lg" : ""}`} role="radiogroup" aria-label="Look">
      {(["minimal", "comic"] as const).map((v) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}>
          {v === "comic" ? "Comic" : "Minimal"}
        </button>
      ))}
    </div>
  );
}
