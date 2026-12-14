import { redirect } from "next/navigation";

// The app opens on the new game (owner, 2026-12-11). The old island app (was /old) is archived in archive/cuts_2026-12-14.
export default function Page() {
  redirect("/play");
}
