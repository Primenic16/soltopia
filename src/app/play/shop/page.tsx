import { ShopScreen } from "@/components/play/ShopScreen";
import { loadCampaign } from "@/lib/campaign/load";

export const metadata = { title: "Topia shop" };

export default async function ShopPage() {
  return <ShopScreen campaign={await loadCampaign()} />;
}
