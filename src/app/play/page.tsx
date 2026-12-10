import { HomeScreen } from "@/components/play/HomeScreen";
import { loadCampaign } from "@/lib/campaign/load";

// Home is the landing screen (owner, 2026-12-10); the island map is the Map tab (/play/map).
export default async function PlayPage() {
  return <HomeScreen campaign={await loadCampaign()} />;
}
