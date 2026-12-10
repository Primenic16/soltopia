import { HomeScreen } from "@/components/play/HomeScreen";
import { loadCampaign } from "@/lib/campaign/load";

export const metadata = { title: "Home" };

export default async function HomePage() {
  return <HomeScreen campaign={await loadCampaign()} />;
}
