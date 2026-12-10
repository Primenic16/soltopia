// Picks the premium code picture or the Fluent 3D one. In dev only, localStorage
// "soltopia.cardArtStyle" ("code" | "fluent") overrides the default so both can be tried in real lessons.
"use client";
import { useEffect, useState } from "react";
import { PremiumArt, type PremiumName, type PProps } from "./premium";
import { FluentArt } from "./fluent";

export function StyledArt({ scene, props, label, style }: { scene: PremiumName; props?: PProps; label: string; style: "code" | "fluent" }) {
  const [s, setS] = useState(style);
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    try {
      const o = localStorage.getItem("soltopia.cardArtStyle");
      if (o === "code" || o === "fluent") setS(o);
    } catch {}
  }, []);
  return s === "fluent" ? <FluentArt scene={scene} props={props} label={label} /> : <PremiumArt scene={scene} props={props} label={label} />;
}
