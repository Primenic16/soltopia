// The Daily Rival: Nathalie (story locked by the project owner, 2026-12-09).
// Your long-term rival on Soltopia: arrogant, cocky, mocks you all the time, and wants
// to be crypto fluent as much as you do. She is a fictional benchmark, never presented
// as a real online player. Art slot is a placeholder until her design is approved.
// Lines are placeholders until ChatGPT writes her voice; she teases, never insults the
// player's money, looks or intelligence, and never gives trading advice.
export const RIVAL = {
  name: "Nathalie",
  art: "rival.portrait",
  /** Her face on the results screen, by outcome for the player. */
  react: { win: "rival.sulk", loss: "rival.laugh", draw: "rival.confused" },
  /** During the duel she reacts to YOUR answers: smug while you think, sulks when you're right, laughs when you miss. */
  moods: { hello: "rival.smug", think: "rival.smug", cheer: "rival.sulk", wrong: "rival.laugh", proud: "rival.mock" },
  /** Her bubble lines during the duel (placeholders until ChatGPT writes her voice). */
  quips: { hello: "Try to keep up.", think: "Tick tock. I'm already done.", cheer: "Hmph. Lucky guess.", wrong: "Ha! Called it.", proud: "Not bad. For you." },
  intro: "Same questions as you, same real market data. Try to keep up.",
  lines: {
    win: "Okay. You got lucky. Don't get used to it.",
    loss: "Was that your best? Cute. See you tomorrow.",
    draw: "A tie? Ugh. I'll fix that tomorrow.",
  },
} as const;
