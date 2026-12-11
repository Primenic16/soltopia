import { redirect } from "next/navigation";

// The app opens on the new game (owner, 2026-12-11). The old island app with the old cast lives at /old.
export default function Page() {
  redirect("/play");
}
