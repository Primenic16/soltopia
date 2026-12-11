"use client";
// The player's character: the build layer, then the hair layer, recoloured for the chosen skin tone
// and hair colour (src/lib/recolor.ts). Shows the drawn layers until the recolour is ready.
import { useEffect, useState } from "react";
import { HAIR_COLORS, LAYER_RATIO, SKIN_TONES, lookLayers, swatch, type PlayerLook } from "@/content/playerLook";
import { recolorPixels, type Rgb } from "@/lib/recolor";

const cache = new Map<string, Promise<string>>();

function recolored(src: string, skin: Rgb | null, hair: Rgb | null): Promise<string> {
  if (!skin && !hair) return Promise.resolve(src);
  const key = `${src}|${skin}|${hair}`;
  let p = cache.get(key);
  if (!p) {
    p = new Promise<string>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (!ctx) return resolve(src);
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, c.width, c.height);
        recolorPixels(data.data, c.width, c.height, skin, hair);
        ctx.putImageData(data, 0, 0);
        c.toBlob((b) => resolve(b ? URL.createObjectURL(b) : src), "image/webp", 0.92);
      };
      img.onerror = () => resolve(src);
      img.src = src;
    });
    cache.set(key, p);
  }
  return p;
}

export function PlayerFigure({ look, className, style }: { look: PlayerLook; className?: string; style?: React.CSSProperties }) {
  const { build, hair } = lookLayers(look);
  const skin = swatch(SKIN_TONES, look.skin).rgb;
  const hairRgb = swatch(HAIR_COLORS, look.hairColor).rgb;
  const [srcs, setSrcs] = useState<{ build: string; hair: string; for: string } | null>(null);
  const want = `${build}|${hair}|${skin}|${hairRgb}`;
  useEffect(() => {
    let live = true;
    // The build layer has no hair; the hair layer carries the face, so it takes both colours.
    Promise.all([recolored(build, skin, null), recolored(hair, skin, hairRgb)]).then(([b, h]) => {
      if (live) setSrcs({ build: b, hair: h, for: want });
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [want]);
  const ready = srcs?.for === want;
  const layer: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" };
  return (
    <div className={className} style={{ position: "relative", aspectRatio: LAYER_RATIO, ...style }} role="img" aria-label="Your character">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={ready ? srcs.build : build} alt="" style={layer} draggable={false} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={ready ? srcs.hair : hair} alt="" style={layer} draggable={false} />
    </div>
  );
}
