// Which code-drawn scene each learn card shows (owner, 2026-12-10: "can you try to do them in code?").
// Keys are the `art` ids in content/campaign. Hand-picked per card; `cardArtFor` falls back to
// keyword rules on the card's title and body, so a new card is never blank.
// Scenes live in src/components/cardart/scenes.tsx. Chart-like scenes are schematics tagged "example".
import type { SceneName, SceneProps } from "@/components/cardart/scenes";

export type CardArtSpec = [SceneName, SceneProps?];

export const CARD_ART: Record<string, CardArtSpec> = {
  /* ---------- World 1: Crypto Basics ---------- */
  "cb.m1.card1": ["agreement"],
  "cb.m1.card2": ["icons", { a: "swap|jar|ruler", b: "swap|save|measure" }],
  "cb.m1.card3": ["bank", { v: "card" }],
  "cb.m1.card4": ["bulb", { v: "question", a: "money online, no bank?" }],
  "cb.m2.card1": ["network", { v: "nobank", a: "computers keep the record" }],
  "cb.m2.card2": ["keys", { v: "private", a: "maths that locks", b: "proves it's yours" }],
  "cb.m2.card3": ["coins", { v: "many", a: "thousands of coins" }],
  "cb.m2.card4": ["trend", { v: "zigzag", a: "can rise or fall fast" }],
  "cb.m3.card1": ["network", { v: "agree", a: "thousands of copies" }],
  "cb.m3.card2": ["chain", { v: "link", a: "each block points to the last" }],
  "cb.m3.card3": ["chain", { v: "broken", a: "change the past: links break" }],
  "cb.m3.card4": ["chain", { v: "public", a: "addresses show, names don't" }],
  "cb.m4.card1": ["network", { v: "nodes", a: "no single boss" }],
  "cb.m4.card2": ["network", { v: "validators", a: "validators check the work" }],
  "cb.m4.card3": ["network", { v: "down", a: "one fails, the rest keep going" }],
  "cb.m4.card4": ["send", { v: "wrong", a: "you", b: "wrong address" }],
  "cb.m5.card1": ["send", { v: "ok", a: "person", b: "person", c: "no bank in between" }],
  "cb.m5.card2": ["pieces", { v: "cap", a: "never more than 21 million" }],
  "cb.m5.card3": ["mining"],
  "cb.m5.card4": ["pieces", { v: "sats", a: "1 bitcoin = 100 million satoshis" }],
  "cb.m6.card1": ["contract", { v: "code", a: "programs on the chain" }],
  "cb.m6.card2": ["contract", { v: "code", a: "runs exactly as written" }],
  "cb.m6.card3": ["contract", { v: "apps", a: "dapps" }],
  "cb.m6.card4": ["gas", { v: "gas", a: "gas: the fee to run code" }],
  "cb.m7.card1": ["speed", { v: "fast", a: "built for speed" }],
  "cb.m7.card2": ["speed", { v: "tiny" }],
  "cb.m7.card3": ["stake", { v: "stake", a: "pays fees, staked for security" }],
  "cb.m7.card4": ["icons", { a: "swap|image|game", b: "exchanges|NFTs|games" }],
  "cb.m8.card1": ["coins", { v: "sol", a: "a chain's own money" }],
  "cb.m8.card2": ["coins", { v: "cointoken" }],
  "cb.m8.card3": ["coins", { v: "stable" }],
  "cb.m8.card4": ["coins", { v: "stable", a: "reserves must be real", b: "can slip below $1" }],
  "cb.m9.card1": ["coins", { v: "pile", a: "price = one coin" }],
  "cb.m9.card2": ["coins", { v: "stack", a: "circulating supply" }],
  "cb.m9.card3": ["formula", {}],
  "cb.m9.card4": ["formula", { a: "low price", b: "huge supply", c: "can be big" }],
  "cb.m10.card1": ["bulb", { v: "myth", a: "Guaranteed profit!" }],
  "cb.m10.card2": ["bulb", { v: "myth", a: "It's anonymous!" }],
  "cb.m10.card3": ["bulb", { v: "myth", a: "It only goes up!" }],
  "cb.m10.card4": ["checklist", { a: "Learn first|Practise, no money|Only what you can lose" }],
  "cb.mastery.card1": ["trophy", { a: "the big check" }],
};

/** Keyword fallback, first match wins. Used only for cards without a hand-picked entry. */
const RULES: [RegExp, CardArtSpec][] = [
  [/seed phrase|backup words/i, ["seed", { v: "tiles" }]],
  [/private key|keys/i, ["keys", { v: "private" }]],
  [/address/i, ["keys", { v: "address" }]],
  [/wallet/i, ["wallet", { v: "keys" }]],
  [/scam|phishing|fake|rug|pump|giveaway/i, ["scam", { v: "warning" }]],
  [/candle|wick/i, ["candles", { v: "anatomy" }]],
  [/support|resistance|breakout/i, ["bands", { v: "levels" }]],
  [/volume/i, ["volume", { v: "bars" }]],
  [/uptrend|downtrend|trend/i, ["trend", { v: "up" }]],
  [/average/i, ["trend", { v: "avg" }]],
  [/stake|validator/i, ["stake", { v: "stake" }]],
  [/swap|dex|pool/i, ["swap", { v: "dex" }]],
  [/fee|gas/i, ["gas", { v: "fee" }]],
  [/stablecoin/i, ["coins", { v: "stable" }]],
  [/token/i, ["coins", { v: "cointoken" }]],
  [/market cap|supply/i, ["formula", {}]],
  [/risk|loss/i, ["gauge", { v: "mid" }]],
  [/plan|rule|check/i, ["checklist", {}]],
  [/block|chain/i, ["chain", { v: "link" }]],
  [/nft/i, ["nft", { v: "unique" }]],
  [/ai|agent|bot/i, ["robot", { v: "agent" }]],
  [/myth/i, ["bulb", { v: "myth" }]],
  [/mastery|big check/i, ["trophy", {}]],
];

export function cardArtFor(id: string, title = "", body = ""): CardArtSpec {
  const hit = CARD_ART[id];
  if (hit) return hit;
  const text = `${title} ${body}`;
  for (const [re, spec] of RULES) if (re.test(text)) return spec;
  return ["bulb", { v: "idea" }];
}
