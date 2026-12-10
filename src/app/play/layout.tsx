import type { Metadata } from "next";
import "./play.css";
import "./kit.css";

export const metadata: Metadata = { title: { default: "Soltopia: The Lost Atlas", template: "%s · Soltopia" } };

// Redesign sprint area. The old island (/) stays untouched.
export default function PlayLayout({ children }: { children: React.ReactNode }) {
  return children;
}
