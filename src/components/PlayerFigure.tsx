// The player's character: every drawn layer of the look, bottom first, in the order lookLayers sets
// (back hair → body → clothes → head + neck → brows → front hair). Each layer is picked for the chosen
// skin tone and hair colour; no recolouring: every combination is its own image.
import { LAYER_RATIO, layerList, lookLayers, type PlayerLook } from "@/content/playerLook";

export function PlayerFigure({ look, className, style }: { look: PlayerLook; className?: string; style?: React.CSSProperties }) {
  const layer: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" };
  return (
    <div className={className} style={{ position: "relative", aspectRatio: LAYER_RATIO, ...style }} role="img" aria-label="Your character">
      {layerList(lookLayers(look)).map((src) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} src={src} alt="" style={layer} draggable={false} />
      ))}
    </div>
  );
}
