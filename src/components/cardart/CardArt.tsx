// A learn card's picture: approved art if ChatGPT's file exists for the slot, otherwise the
// code-drawn scene from src/content/cardArt.ts (never a blank placeholder).
import { ArtSlot } from "@/components/ui";
import { asset } from "@/content/assets";
import { cardArtFor } from "@/content/cardArt";
import { SceneArt } from "./scenes";

export function CardArt({ id, title, body, className = "" }: { id: string; title: string; body?: string; className?: string }) {
  if (asset(id).file) return <ArtSlot id={id} className={className} alt={title} />;
  const [scene, props] = cardArtFor(id, title, body);
  return (
    <div className={`ca-wrap ${className}`}>
      <SceneArt scene={scene} props={props} label={`Illustration: ${title}`} />
    </div>
  );
}
