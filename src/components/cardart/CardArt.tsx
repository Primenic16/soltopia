// A learn card's picture: approved art if ChatGPT's file exists for the slot, otherwise a code-drawn
// picture: the premium story scene where one exists (PREMIUM_ART), else the flat scene (CARD_ART).
import { ArtSlot } from "@/components/ui";
import { asset } from "@/content/assets";
import { cardArtFor, PREMIUM_ART, CARD_ART_STYLE } from "@/content/cardArt";
import { SceneArt } from "./scenes";
import { StyledArt } from "./StyledArt";

export function CardArt({ id, title, body, className = "", flat = false, style }: { id: string; title: string; body?: string; className?: string; flat?: boolean; style?: "code" | "fluent" }) {
  if (asset(id).file) return <ArtSlot id={id} className={className} alt={title} />;
  const prem = !flat && PREMIUM_ART[id];
  if (prem)
    return (
      <div className={`ca-wrap ${className}`}>
        <StyledArt scene={prem[0]} props={prem[1]} label={`Illustration: ${title}`} style={style ?? CARD_ART_STYLE} />
      </div>
    );
  const [scene, props] = cardArtFor(id, title, body);
  return (
    <div className={`ca-wrap ${className}`}>
      <SceneArt scene={scene} props={props} label={`Illustration: ${title}`} />
    </div>
  );
}
