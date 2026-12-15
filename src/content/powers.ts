// Character superpowers (docs/characters/PLAYER_PERKS.md, owner OK 2026-12-13 via the parent session).
// A power is a live CoinGecko read shown as a card in missions and the Daily Rival. Guardrails:
// - It shows real data with its time and source; it never trades, never answers, never advises.
// - Charges per mission (1-3). A read that fails is not charged ("the charge is refunded").
// - Every read goes through /api/power, cached server-side and shared by all players (free API plan).
// - Wording: Aiko "see the 7-day high and low" (not "set your stop"); Leila and Mateo keep their warnings
//   on the card; Valentina is a "spot the risk" exercise inside missions only (checklist first, pools second).
// Starters (Alex, Rachel) have no power.

export type PowerKind =
  | "range7" | "trending" | "coolhead" | "profile" | "deepdive" | "longview" | "volatility" | "candles"
  | "dips" | "wave" | "speed" | "meme" | "onecoin" | "strength" | "earlybird" | "scamshield" | "clutch";

export type Power = {
  kind: PowerKind;
  name: string;
  /** One line: what the card shows. */
  what: string;
  /** Uses per mission (1-3). */
  charges: 1 | 2 | 3;
  /** The card reads one coin, picked by the player from the featured coins. */
  perCoin: boolean;
  /** Missions only (not the Daily Rival). */
  missionOnly?: boolean;
  /** Shown on the card itself, always. */
  warning?: string;
};

export const POWERS: Record<string, Power> = {
  aiko: { kind: "range7", name: "Battle Plan", what: "See the coin's 7-day high and low, and where the price sits between them.", charges: 2, perCoin: true },
  mateo: { kind: "trending", name: "Hype Radar", what: "The 7 coins people search most on CoinGecko right now.", charges: 2, perCoin: false, warning: "Hype is not research. Trending means many people searched it, not that it's a good coin." },
  amara: { kind: "coolhead", name: "Cool Head", what: "Is today's move normal or extreme for this coin? Its 24h change against its usual daily move this week.", charges: 2, perCoin: true },
  finn: { kind: "profile", name: "Second Look", what: "The coin's profile: rank, supply, all-time high and how far it is from it.", charges: 3, perCoin: true },
  priya: { kind: "deepdive", name: "Deep Dive", what: "What the project is, what it's for, and which categories it sits in.", charges: 2, perCoin: true },
  kofi: { kind: "longview", name: "Long View", what: "The one-year picture instead of today's: the year's high, low and change.", charges: 2, perCoin: true },
  sofia: { kind: "volatility", name: "Volatility Meter", what: "How much this coin swung in the last 24 hours, from calm to wild.", charges: 2, perCoin: true, warning: "Big swings cut both ways. A wild coin can fall as fast as it rises." },
  jun: { kind: "candles", name: "Candle Vision", what: "The last few 30-minute candles, each one named: up, down or undecided.", charges: 2, perCoin: true },
  leila: { kind: "dips", name: "Dip Finder", what: "The big coins that fell the most in the last 24 hours.", charges: 2, perCoin: false, warning: "Cheap is not the same as good. A coin can keep falling after a dip." },
  noah: { kind: "wave", name: "Wave Check", what: "The whole market's mood: total value, 24h change, Bitcoin and Ether's share.", charges: 3, perCoin: false },
  mei: { kind: "speed", name: "Speed Read", what: "One-glance board: the top movers up and down among the 100 biggest coins.", charges: 2, perCoin: false },
  diego: { kind: "meme", name: "Meme Meter", what: "How meme coins as a group did in 24 hours, against the whole market.", charges: 2, perCoin: false },
  hana: { kind: "onecoin", name: "One Coin", what: "One clean card: price, 24h and 7-day change. Nothing else.", charges: 3, perCoin: true },
  jaylen: { kind: "strength", name: "Strength Test", what: "How much of the coin traded today compared with its size: real muscle or a light day.", charges: 2, perCoin: true },
  valentina: { kind: "earlybird", name: "Early Bird", what: "Spot the risk: a checklist first, then the hottest new Solana pools to test it on.", charges: 1, perCoin: false, missionOnly: true, warning: "New pools are where most scams start. This is an exercise in spotting risk, not a list to buy from." },
  tane: { kind: "scamshield", name: "Scam Shield", what: "Coins that share this coin's name or ticker, so you can tell the real one from copies.", charges: 2, perCoin: true },
  // The rivals (earned after the Masked Council). Dario shows off charts; Nathalie studies the project first.
  dario: { kind: "candles", name: "Chart Flex", what: "The last few 30-minute candles, each one named: up, down or undecided.", charges: 2, perCoin: true },
  nathalie: { kind: "deepdive", name: "Homework", what: "What the project is, what it's for, and which categories it sits in.", charges: 2, perCoin: true },
  rico: { kind: "clutch", name: "Clutch Time", what: "The biggest exchanges right now, by 24-hour trading volume.", charges: 2, perCoin: false },
};

export const powerOf = (characterId: string | undefined) => (characterId ? POWERS[characterId] : undefined);
export const POWER_KINDS = new Set<PowerKind>(Object.values(POWERS).map((p) => p.kind));

/** The card the server sends back: generic, so one renderer draws every power. Numbers come from CoinGecko only. */
export type PowerCard = {
  kind: PowerKind;
  title: string;
  /** Key facts, label → value. */
  rows?: { label: string; value: string; tone?: "up" | "down" }[];
  /** A ranked list (coins, exchanges, pools). */
  list?: { label: string; value: string; sub?: string; tone?: "up" | "down"; flags?: string[] }[];
  /** 0..1 gauge with its words. */
  gauge?: { value: number; low: string; high: string; label: string };
  /** A few sentences (Deep Dive). */
  text?: string;
  /** Valentina: shown before the pools. */
  checklist?: string[];
  /** The CoinGecko endpoint(s) the card came from, for the source label. */
  endpoint: string;
  fetchedAt: string;
};

/** Each character's perk (docs/characters/PLAYER_PERKS.md). Shown on the character sheet; not wired into the game yet. */
export const PERKS: Record<string, string> = {
  aiko: "Lessons that teach stop-losses give +10% $TOPIA.",
  mateo: "Your first mission of the day gives one more Daily Rival try.",
  amara: "Once a day, a wrong answer costs no streak.",
  finn: "Hints cost nothing in World 1.",
  priya: "One bonus question per lesson, with extra $TOPIA.",
  kofi: "Holding missions pay double.",
  sofia: "Bold choices that turn out right pay +20%.",
  jun: "Chart lessons open one world early.",
  leila: "Shop items cost 10% less $TOPIA.",
  noah: "His idle animation rides the market: calm when it's flat, surfing when it moves.",
  mei: "Timed questions give +5 seconds.",
  diego: "A lost Rival round gives back 25% of the $TOPIA bet.",
  hana: "Her streak bonus never resets, it only pauses.",
  jaylen: "Your daily streak gives +1 extra $TOPIA a day.",
  valentina: "Your first lesson before 9 am gives double $TOPIA.",
  tane: "Fake-token missions can't be failed on the first try: he warns you.",
  rico: "Daily Rival wins in the last round pay +25%.",
};
