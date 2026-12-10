import { redirect } from "next/navigation";

// Home moved to /play when it became the landing screen; old links still work.
export default function OldHomePage() {
  redirect("/play");
}
