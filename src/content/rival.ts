// The fictional Daily Rival. PLACEHOLDER: ChatGPT designs the rival character,
// name and voice; the project owner approves. The rival is a fictional
// benchmark, never presented as a real online player.
export const RIVAL = {
  name: "The Rival",
  art: "rival.portrait",
  intro: "Same questions as everyone today, from real market data. Beat my score.",
  lines: {
    win: "Fine. You got me today. Same time tomorrow.",
    loss: "Better luck tomorrow. I'll be here.",
    draw: "A tie. Neither of us is happy about it.",
  },
} as const;
