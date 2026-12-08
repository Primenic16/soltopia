"use client";
import { useEffect, type ReactNode } from "react";

/** Bottom sheet on phones, centred card on desktop. */
export function Sheet({ children, onClose, label }: { children: ReactNode; onClose?: () => void; label: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

/** Character + speech bubble */
export function Speaker({ img, name, children }: { img: string; name: string; children: ReactNode }) {
  return (
    <div className="speaker">
      <img src={img} alt={name} className="speaker__img" draggable={false} />
      <div className="speaker__bubble">
        <b className="speaker__name">{name}</b>
        <p>{children}</p>
      </div>
    </div>
  );
}
