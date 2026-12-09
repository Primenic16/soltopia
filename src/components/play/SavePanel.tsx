"use client";
// Save management: automatic local save, backup code (move to another
// device/browser), restore, reset. No account or server needed.
import { useEffect, useState } from "react";
import type { ProgressionState } from "@/lib/progression";
import { progression } from "@/lib/progressionStore";
import { decodeSave, encodeSave } from "@/lib/saveCode";
import { TactileButton } from "@/components/ui";

export function SavePanel({ p }: { p: ProgressionState }) {
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [paste, setPaste] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
  }, []);

  const copy = async () => {
    const c = encodeSave(p);
    setCode(c);
    try {
      await navigator.clipboard.writeText(c);
      setMsg({ ok: true, text: "Backup code copied. Keep it somewhere safe." });
    } catch {
      setMsg({ ok: true, text: "Select the code below and copy it." });
    }
  };

  const restore = () => {
    const r = decodeSave(paste);
    if (!r.ok) return setMsg({ ok: false, text: r.reason });
    const s = r.state;
    const summary = `${s.xp} XP, ${Object.keys(s.missions).length} missions cleared${s.profile.name ? `, player ${s.profile.name}` : ""}`;
    if (!window.confirm(`Replace the progress on this device with the backup (${summary})? This can't be undone.`)) return;
    progression.replace(s);
    setPaste("");
    setMsg({ ok: true, text: `Restored: ${summary}.` });
  };

  const reset = () => {
    if (!window.confirm("Delete all progress on this device and start again? Make a backup code first if you might want it back.")) return;
    progression.reset();
  };

  return (
    <section className="panel save" aria-labelledby="save-h">
      <h2 id="save-h">Your save</h2>
      <p className="wallet__note">
        Progress saves automatically on this device{persisted ? " (protected from automatic clean-up)" : ""}. To play on another browser or device, copy a backup code here and restore it there.
      </p>
      <div className="save__row">
        <TactileButton tone="ghost" onClick={copy}>
          Copy backup code
        </TactileButton>
      </div>
      {code && <textarea className="save__code" readOnly value={code} rows={3} onFocus={(e) => e.currentTarget.select()} aria-label="Your backup code" />}
      <label className="field">
        <span>Restore from a backup code</span>
        <textarea className="save__code" value={paste} onChange={(e) => setPaste(e.target.value)} rows={3} placeholder="Paste a code that starts with SOLTOPIA1." />
      </label>
      <div className="save__row">
        <TactileButton onClick={restore} disabled={!paste.trim()}>
          Restore
        </TactileButton>
        <TactileButton tone="danger" onClick={reset}>
          Reset progress
        </TactileButton>
      </div>
      {msg && (
        <p className={msg.ok ? "save__ok" : "wallet__error"} role="status">
          {msg.text}
        </p>
      )}
    </section>
  );
}
