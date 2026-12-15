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
  { id: "gentle", label: "Gentle", sample: "Not this one. Have a look at why." },
  { id: "cheeky", label: "Cheeky", sample: "Your gut called. It wants a refund." },
  { id: "savage", label: "Savage", sample: "One brain cell, and it's on vacation." },
];

/** Asked before the game (owner, 2026-12-10). Female → Dario is your rival, male or other → Nathalie. */
export const GENDERS = [
  { id: "male", label: "Male" },
  { id: "female", label: "Female" },
  { id: "other", label: "Other" },
] as const;

export const ONBOARDING_COPY = {
  askGender: "Are you male, female or other?",
  genderWhy: "This picks your rival: another newcomer who wants to catch the raiders first. You can change it in settings.",
  askLook: "Now make your character",
  lookWhy: "This is you on the island. Female or Male also picks your rival. Change either any time from Me.",
  intro: "I'm Sollie, the island's detective. You washed up on my beach.",
  askName: "Partners it is! What should I write in my notebook? Your name, partner.",
  askGenderIntro: "And are you a woman or a man?",
  askGoal: (name: string | null) => `What do you want out of this${name ? `, ${name}` : ""}?`,
  askLevel: "How much do you know already? Be honest. Detectives can tell.",
  askDaily: "How much time can you give the case each day?",
  askAge: "Before I roast you properly: how old are you?",
  askRoast: "How much roasting can you take?",
  savageLocked: "Savage is 18+ only. You get Cheeky at most.",
  /** The one roast question in onboarding (owner 2026-12-14: "keep this but make it simpler"). */
  askRoastOnly: "How much roasting can you take?",
  roastNote: "Picking Savage means you're 18 or older. Change it any time in Settings.",
  done: "Practice only: no real money, no trading advice.",
};

/**
 * The opening. Sollie asks a question nobody can answer. Every answer is wrong
 * (owner, 2026-12-09), he roasts you, then flies you to Soltopia, the crypto-native island.
 * Kept free of price predictions: it is a knowledge trap, not a market call.
 */
export const IMPOSSIBLE = {
  hello: "You're awake. Good. Before we start, a quick test.",
  question: "In exactly one sentence: how does a validator's vote reach supermajority finality while a leader is skipping slots, and what happens to the fork it abandoned?",
  answers: [
    { id: "a", label: "Uh, the blockchain just... knows?" },
    { id: "b", label: "Proof of vibes" },
    { id: "c", label: "Is this about the stock market?" },
    { id: "d", label: "Can I phone a friend?" },
  ],
  roasts: {
    a: "\u201cThe blockchain just knows.\u201d Incredible. I've heard smarter things from a coconut.",
    b: "Proof of vibes. Wow. That's not even a real thing, and you said it with confidence.",
    c: "The stock market. Oh no. Oh no no no.",
    d: "Your friend doesn't know either. Nobody knows. That's the point.",
  } as Record<string, string>,
  verdict: "Yeah. You don't know crypto. Neither did the islanders they robbed. It's not your fault.",
  trip: "Here's the case. Raiders hit Soltopia in the night and wrecked the mentors' homes. They leave a little gold mask on every door. I've been on this alone, and they don't know your face. The mentors will train you, one lesson at a time. Partners?",
};

export const AGES = [
  { id: "adult", label: "18 or older" },
  { id: "minor", label: "Under 18" },
] as const;

/** Sollie's line for the player's chosen goal (shown on the map and My Sollie). */
export const GOAL_LINES: Record<string, string> = {
  prices: "We'll start with why prices move. Spoiler: it's people. The raiders fake that part.",
  charts: "Charts look scary. They're just people arguing in candle form. The raiders hope you never learn to read them.",
  mistakes: "Good plan. Every raider trick needs you to skip the basics. We won't.",
  curious: "Curious is good. Curious and careful makes a detective.",
};
