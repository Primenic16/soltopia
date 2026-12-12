// The player's character: the drawn build layer, the clothes layer if any, then the drawn hair layer (which carries the face),
// both picked for the chosen skin tone and hair colour. No recolouring: every combination is its own image.
import { LAYER_RATIO, lookLayers, type PlayerLook } from "@/content/playerLook";

export function PlayerFigure({ look, className, style }: { look: PlayerLook; className?: string; style?: React.CSSProperties }) {
  const { build, clothes, hair } = lookLayers(look);
  const layer: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" };
  return (
    <div className={className} style={{ position: "relative", aspectRatio: LAYER_RATIO, ...style }} role="img" aria-label="Your character">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={build} alt="" style={layer} draggable={false} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {clothes && <img src={clothes} alt="" style={layer} draggable={false} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={hair} alt="" style={layer} draggable={false} />
    </div>
  );
}
