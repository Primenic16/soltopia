// What a /play screen shows while it loads (critique 2026-12-12, #9: a blank pastel screen for
// seconds read as broken). Server-safe: no hooks, so it works in loading.tsx and Suspense fallbacks.
export function PlayLoading({ label = "Loading" }: { label?: string }) {
  return (
    <div className="play play--twilight play-loading" data-theme="minimal" role="status" aria-live="polite">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="play-loading__sollie" src="/art/flat/sollie/avatar.webp" alt="" width={96} height={96} />
      <p className="play-loading__label">
        {label}
        <span className="play-loading__dots" aria-hidden>
          <i>.</i>
          <i>.</i>
          <i>.</i>
        </span>
      </p>
    </div>
  );
}
