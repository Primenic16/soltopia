import { DeskScreen } from "@/components/play/ArnoldScreens";
import { loadCampaign } from "@/lib/campaign/load";

export const metadata = { title: "Arnold's Desk" };

export default async function DeskPage() {
  return <DeskScreen campaign={await loadCampaign()} />;
}
