import { ScannerScreen } from "@/components/play/ScannerScreen";
import { loadCampaign } from "@/lib/campaign/load";

export const metadata = { title: "Arnold's Big Screen" };

export default async function ScannerPage() {
  return <ScannerScreen campaign={await loadCampaign()} />;
}
