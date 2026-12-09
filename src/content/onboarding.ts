// Onboarding questions and profile options. WORKING COPY: ChatGPT owns the
// final wording and Sollie's voice; ids are stored in saves, so keep ids stable.
import type { DailyGoal, RoastLevel } from "@/lib/progression";

export const GOALS = [
  { id: "prices", label: "Understand how crypto prices move" },
  { id: "charts", label: "Read charts with confidence" },
  { id: "mistakes", label: "Avoid beginner mistakes" },
  { id: "curious", label: "Just curious" },
] as const;

export const LEVELS = [
  { id: "new", label: "Brand new", sub: "Never looked at a chart" },
  { id: "some", label: "A little", sub: "I've bought a coin before" },
  { id: "charts", label: "Some charts", sub: "I know what a candle is" },
] as const;

export const DAILY_GOALS: { id: DailyGoal; label: string; sub: string }[] = [
  { id: "casual", label: "Casual", sub: "About 5 minutes a day" },
  { id: "regular", label: "Regular", sub: "About 10 minutes a day" },
  { id: "serious", label: "Serious", sub: "20 minutes or more" },
];

export const ROAST: { id: RoastLevel; label: string; sample: string }[] = [
  { id: "gentle", label: "Gentle", sample: "Close. Have a look at why." },
  { id: "cheeky", label: "Cheeky", sample: "Bold choice. Wrong, but bold." },
  { id: "savage", label: "Savage", sample: "I've seen coconuts read charts better." },
];

export const ONBOARDING_COPY = {
  intro: "I'm Sollie. I lost my Atlas. You're helping me find it.",
  askName: "What should I call you?",
  askGoal: (name: string | null) => `What do you want out of this${name ? `, ${name}` : ""}?`,
  askLevel: "How much do you know already?",
  askDaily: "How much time can you give me each day?",
  askRoast: "How hard should I roast you when you're wrong?",
  done: "Practice only: no real money, no trading advice.",
};

/** Sollie's line for the player's chosen goal (shown on the map and My Sollie). */
export const GOAL_LINES: Record<string, string> = {
  prices: "We'll start with why prices move at all. Spoiler: it's people.",
  charts: "Charts look scary. They're just people arguing in candle form.",
  mistakes: "Good plan. Most mistakes are skipping the basics. We won't.",
  curious: "Curious is good. Curious and careful is better.",
};
