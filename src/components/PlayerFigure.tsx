// The player's character. Once CAST_READY (content/players.ts), it is one whole drawing of the chosen
// ready-made character. Before that, every drawn layer of the built look, bottom first, in the order
// lookLayers sets (back hair → body → clothes → head + neck → brows → front hair).
import { LAYER_RATIO, layerList, lookLayers, type PlayerLook } from "@/content/playerLook";
import { CAST_READY, CHAR_RATIO, charArt, charOf } from "@/content/players";

const layer: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" };

export function PlayerFigure({ look, className, style }: { look: PlayerLook; className?: string; style?: React.CSSProperties }) {
  if (CAST_READY) {
    const c = charOf(look);
    return (
      <div className={className} style={{ position: "relative", aspectRatio: CHAR_RATIO, ...style }} role="img" aria-label={`Your character, ${c.name}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={charArt(c)} alt="" style={{ ...layer, objectPosition: "bottom" }} draggable={false} />
      </div>
    );
  }
  return (
    <div className={className} style={{ position: "relative", aspectRatio: LAYER_RATIO, ...style }} role="img" aria-label="Your character">
      {layerList(lookLayers(look)).map((src) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} src={src} alt="" style={layer} draggable={false} />
      ))}
    </div>
  );
}
