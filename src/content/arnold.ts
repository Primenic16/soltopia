// Arnold the Gekko: Soltopia's market data guide (locked 2026-12-09).
// He appears whenever real CoinGecko data is on screen. Friendly and
// analytical, the calm counterweight to Sollie's roasts.
// WORKING COPY: ChatGPT owns his final lines; the project owner approves.
// Don't call him CoinGecko's mascot until CoinGecko gives permission.
export const ARNOLD = {
  name: "Arnold",
  role: "Market data guide",
  art: "arnold.idle",
  lines: {
    liveIntro: "These are real market numbers. Raiders say whatever sounds good. Numbers don't. Read them closely.",
    liveLoaded: "Fresh from the market. I checked them twice.",
    rival: "Today's questions use real daily candles. Same truth for everyone.",
  },
} as const;
