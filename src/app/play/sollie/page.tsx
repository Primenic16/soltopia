import { SollieScreen } from "@/components/play/SollieScreen";
import { loadCampaign } from "@/lib/campaign/load";

export const metadata = { title: "My Sollie" };

export default async function SolliePage() {
  return <SollieScreen campaign={await loadCampaign()} />;
}
