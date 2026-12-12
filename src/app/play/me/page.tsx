import { MeScreen } from "@/components/play/MeScreen";
import { loadCampaign } from "@/lib/campaign/load";

export const metadata = { title: "Me" };

export default async function MePage() {
  return <MeScreen campaign={await loadCampaign()} />;
}
