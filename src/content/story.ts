// Story dialogue (owner, 2026-12-13: "all the dialogue should now be centered about the story line... it needs to be
// mysterious"; "yes go with detective sollie and that tone"). Source: docs/STORY.md. Lines that already have a home
// (mentors.ts, stages.ts, arnold.ts, rivalFlirt.ts, onboarding.ts, sollie.ts, lesson JSON) were rewritten in place;
// this file holds the new ones the UI wires in.
// Rules: plain, short words; mysterious; no financial advice; no real people (real names only on True Story cards).
// The running clue is the small gold mask the raiders leave on every door. It matches the Masked Council's masks and
// is only explained at the summit. DRAFT until the owner approves.
import type { Mood } from "./mentors.ts";
import type { VillainId } from "./villains.ts";
import { MENTOR_SENDOFF } from "./villains.ts";

/** The opening: 3 pictures (docs/STORY.md). A caption per picture, then Sollie on the beach. */
export const OPENING = {
  captions: [
    "Soltopia. Sun, trade and laughter. Arnold watches the market on his big screen.",
    "One night in Soltopia, hooded raiders ravaged the islanders' houses. Doors kicked in, crypto wallets flashing $0.01, cries in the night. Then they ran to the mountain.",
    "Morning. You wake on the beach, wrapped in a blanket.",
  ],
  sollie: [
    "Ahhh, you finally woke up!",
    "You're on Soltopia, my friend. You washed up on the beach, I found you and patched you up!",
    "Don't worry. You're safe here!",
    "Well, my friends' assets have been stolen. You could help me find the culprits.",
    "They leave one of these on every door. A little gold mask. Nobody knows what it means. Yet.",
  ],
  /** Your lines on the beach (owner 2026-12-15). */
  you: ["Where... where am I?", "Th... thank you! I don't remember anything!", "How can I help you back?"],
  /** The intro's last panel (owner 2026-12-14: one short intro, "go" last). Sollie's line from the old opening. */
  go: "The mentors will train you, one lesson at a time. Partners?",
};

/** Each mentor after the lessons: their Arena fight, then their life once their villain falls. */
export type MentorStory = {
  /** Before the mentor fight. */
  fightIntro: string;
  /** You win the mentor fight. Always ends with MENTOR_SENDOFF. */
  fightWin: string;
  /** You lose the mentor fight. */
  fightLose: string;
  /** World screen line once their villain is beaten (replaces mentors.ts lines.world). */
  after: string;
  /** World scene talk once their villain is beaten (replaces stages.ts talk). Grateful, with one clue. */
  talkAfter: { line: string; mood: Mood }[];
};

const win = (lead: string) => `${lead} ${MENTOR_SENDOFF}`;

export const MENTOR_STORY: Record<string, MentorStory> = {
  "crypto-basics": {
    fightIntro: "Show me what you've learned. They fooled the whole island with one fake coin.",
    fightWin: win("You can tell real from fake now."),
    fightLose: "Not yet. Come back when you can tell real from fake.",
    after: "My paintings are back on the walls. Thank you, partner. But she wasn't working alone.",
    talkAfter: [
      { mood: "cheer", line: "Look! Every painting, back where it belongs." },
      { mood: "think", line: "The queen's mask was cardboard. But the one on my door was real gold." },
      { mood: "proud", line: "Someone bigger sent her. Keep climbing, and be careful." },
    ],
  },
  "wallets-safety": {
    fightIntro: "Whistle's ready. Show me you can guard your keys better than I guarded my tower.",
    fightWin: win("Your keys are safe with you."),
    fightLose: "Not yet. A shark would've had you. Back to the missions.",
    after: "My tower's full again. Thank you. But the Ghost kept looking up the mountain, as if someone was watching him.",
    talkAfter: [
      { mood: "cheer", line: "Rescue box full, whistle back on its hook. Thank you." },
      { mood: "think", line: "The Ghost only opened the doors. The coins went somewhere higher." },
      { mood: "proud", line: "Keep your keys close. And keep your eyes on that summit." },
    ],
  },
  "market-fundamentals": {
    fightIntro: "My stall, my rules. Show me you can see through the hype.",
    fightWin: win("Hype won't fool you now."),
    fightLose: "Not yet. The crowd still pulls you along. Back to the missions.",
    after: "New nets, honest prices. Thank you. But the Rascal said half the money was never his to keep.",
    talkAfter: [
      { mood: "cheer", line: "The harbour trusts its prices again. Thanks to you." },
      { mood: "think", line: "The Rascal paid someone a share of every sale. A share of what? To whom?" },
      { mood: "proud", line: "Follow the money, partner. It always goes somewhere." },
    ],
  },
  "reading-charts": {
    fightIntro: "One last inspection. Show me you can read the cracks before the tower falls.",
    fightWin: win("You read a chart like an architect."),
    fightLose: "Not yet. You missed a crack. Back to the plans.",
    after: "My crane is standing again. Thank you. But the Wizard swore someone promised him the spell would hold.",
    talkAfter: [
      { mood: "cheer", line: "Crane up, plans safe, and only one bucket knocked over today." },
      { mood: "think", line: "I found letters in his tower. No names. Just a little mask drawn at the bottom." },
      { mood: "proud", line: "Whoever wrote them is still up there. Read carefully on the way." },
    ],
  },
  "risk-strategy": {
    fightIntro: "One game. Show me you protect your pieces before you chase the prize.",
    fightWin: win("You play the long game now."),
    fightLose: "Not yet. You gave away too many pieces. Back to the board.",
    after: "My king is home. Thank you. But the Baron's books show a payment every month, sent to the top.",
    talkAfter: [
      { mood: "cheer", line: "My king is back on his square. Checkmate, Baron." },
      { mood: "think", line: "Every month, the same amount, to the same place. Near the summit." },
      { mood: "proud", line: "Somebody up there plays a bigger game. Think three moves ahead." },
    ],
  },
  "solana-onchain": {
    fightIntro: "Last mentor, last test. Show me you can follow a trail to the end.",
    fightWin: win("You can follow any trail now."),
    fightLose: "Not yet. You lost the trail. Back to the lookout.",
    after: "New screens, and the trail is clear. Thank you. Every road on the chain leads to the summit.",
    talkAfter: [
      { mood: "cheer", line: "Every screen working. And look what they show." },
      { mood: "think", line: "All six trails meet at one address, at the very top. Nobody knows who holds it." },
      { mood: "proud", line: "This is where the hunt really starts. Go, partner. Carefully." },
    ],
  },
};

/** What each villain says during their fight. `hurt`: you answered right. `gloat`: you answered wrong.
 *  `win`: they beat you. `ko`: you beat them (each lair's ko drops a clue that someone bigger is behind them). */
export type VillainLines = { intro: string; think: string; hurt: string; gloat: string; win: string; ko: string };

export const VILLAIN_LINES: Record<VillainId, VillainLines> = {
  nocoin: {
    intro: "Welcome to my palace. Everything here is real. Don't touch the walls.",
    think: "Take your time. My coin isn't going anywhere. It never went anywhere.",
    hurt: "You checked the chain? Nobody checks the chain!",
    gloat: "See? Believing is so much easier than checking.",
    win: "Another believer. Wonderful.",
    ko: "Fine! It was cardboard. All of it. But this gold mask isn't mine. They gave it to me.",
  },
  "vault-ghost": {
    intro: "You can't catch what you can't see.",
    think: "Shh. Listen. That's the sound of an empty vault.",
    hurt: "You kept your own keys? How rude.",
    gloat: "Thank you. I'll keep that.",
    win: "Gone. Like everything else in here.",
    ko: "All right, all right. I only opened the door. The coins went higher up the mountain.",
  },
  "rug-rascal": {
    intro: "Step right up! Buy all you like. Selling? That's a different game.",
    think: "Hurry, hurry, the price is climbing!",
    hurt: "You looked at the liquidity? That's cheating!",
    gloat: "Ha! Hype beats homework every time.",
    win: "Thanks for playing. No refunds.",
    ko: "Okay, the tent's empty. Half the money was never mine to keep anyway.",
  },
  "stable-wizard": {
    intro: "My coin is always worth one dollar. Always. Don't look at the chart.",
    think: "Steady... steady... it's magic, you see.",
    hurt: "Stop reading the candles!",
    gloat: "One dollar. Probably. Roughly.",
    win: "The spell holds. For now.",
    ko: "The spell broke. It was never magic. They told me it would hold.",
  },
  "yield-baron": {
    intro: "Welcome to my bank. Safe, steady returns, and the doors lock from the outside.",
    think: "Think it over. The interest grows while you wait.",
    hurt: "You asked where the yield comes from? Nobody asks that.",
    gloat: "Lovely. Your deposit is safe with me. Mostly with me.",
    win: "Withdrawals paused. Forever.",
    ko: "Fine, open the doors. The money went up the mountain every month, like they asked.",
  },
  "exchange-king": {
    intro: "Kneel before the biggest exchange on the island! Don't look behind the throne.",
    think: "Trust me. My vault is full. Probably.",
    hurt: "Proof of reserves? Who let the auditor in?",
    gloat: "See? Nobody checks. Nobody ever checks.",
    win: "Long live the King. And his customers' money.",
    ko: "The vault's empty. And I wasn't the only one spending from it.",
  },
  syndicate: {
    intro: "We don't rug. We break in.",
    think: "Read slowly. Or don't. We prefer it when you don't.",
    hurt: "You checked what you signed. Annoying.",
    gloat: "One click. That's all we ever need.",
    win: "Signed, sealed, emptied.",
    ko: "The doors are open. They're waiting upstairs. They always were.",
  },
  mastermind: {
    intro: "So. The newcomer with no face we knew. Sit down. Let's talk money.",
    think: "Everyone has a price. What's yours?",
    hurt: "You learned too much. That was never the plan.",
    gloat: "Greed is patient. So are we.",
    win: "The island will forget. They always do.",
    ko: "The masks come off. You read the chain, the data, the truth. We never thought anyone would.",
  },
};

/** Sollie's case notebook: a page for each villain caught (docs/STORY.md). It doubles as the story-progress screen.
 *  `clue` points one step higher up the mountain; the last page closes the case. */
export const CASE_NOTEBOOK = {
  cover: "Case: the Soltopia raids. Lead detective: Sollie. Partner: you.",
  empty: "Nothing here yet. Catch a raider, and I'll write it down.",
  pages: {
    nocoin: { title: "Queen Nocoin, caught", note: "Sold a coin with no chain behind it. The whole palace was cardboard.", clue: "Another gold mask. Same as the others. She says someone gave it to her." },
    "vault-ghost": { title: "The Vault Ghost, caught", note: "Emptied the vault because nobody held their own keys.", clue: "The coins didn't go out to sea. They went up the mountain." },
    "rug-rascal": { title: "The Rug Rascal, caught", note: "Let everyone buy and nobody sell, then ran with the money.", clue: "Half his takings were paid away. A share, he said. To whom?" },
    "stable-wizard": { title: "The Stable Wizard, caught", note: "Promised a coin that always stays at $1. The chart showed the crack.", clue: "Letters in his tower, signed only with a little drawn mask." },
    "yield-baron": { title: "The Yield Baron, caught", note: "Promised safe, high interest, then locked the doors.", clue: "A payment every month, same amount, to an address near the summit." },
    "exchange-king": { title: "The Exchange King, caught", note: "Spent his customers' money. On-chain checks showed the empty vault.", clue: "A screen behind his throne showed all six lairs at once. Someone was watching." },
    syndicate: { title: "The Shadow Syndicate, caught", note: "Tricked the signers with a fake screen and emptied a cold wallet.", clue: "They didn't keep the money either. It went one floor higher." },
    mastermind: { title: "The Masked Council, unmasked", note: "Six gold masks, one table. They paid for every raid.", clue: "Case closed. Every home rebuilt, every $TOPIA returned. Thank you, partner." },
  } satisfies Record<VillainId, { title: string; note: string; clue: string }>,
  /** Under the last open page, before the summit. */
  summitHint: "My notes stop at the summit. Whoever is up there, they don't like the truth.",
};

/** Arnold's money-trail lines, one per world (shown with live data once that world is reached). He sees the money
 *  move on the chain, never who moves it, until the summit. */
export const ARNOLD_TRAIL: Record<string, string> = {
  "crypto-basics": "Someone keeps moving big money up the mountain. I can see it on the chain. I can't see who.",
  "wallets-safety": "The vault's coins didn't go out to sea. They went up.",
  "market-fundamentals": "Every coin the Rascal sold, a slice went somewhere higher.",
  "reading-charts": "The night the Wizard's coin cracked, payments kept climbing the hill.",
  "risk-strategy": "The Baron paid someone each month. Same amount, same address, near the top.",
  "solana-onchain": "All the trails meet at one address, at the summit. I don't know who holds the key.",
};

/** Sollie in help and empty screens: the detective voice. */
export const SOLLIE_CASE = {
  hint: "My notes say: read the question twice. The raiders count on people guessing.",
  stuck: "Stuck? Every case has a slow day. Let's check the chain together.",
  mountainLocked: "Not yet, partner. Beat the mentor first. Then we go up.",
  rivalDaily: "Who's the better raider-hunter today? Same questions, same truth.",
};

/** The Story screen (/play/story; owner 2026-12-14: "can we have a story section to explain the game?"). Six short
 *  chapters, one scene each, from docs/STORY.md. The worlds are whole; only the mentors' homes were wrecked. The
 *  Masked Council stays a mystery here: chapter 5 only names the Syndicate and the gold masks. */
export type StoryChapter = { id: string; title: string; text: string };
export const STORY_CHAPTERS: StoryChapter[] = [
  { id: "beach", title: "Washed up", text: "You wake on a beach. A dodo is watching over you. It's Detective Sollie. He patched you up, and now he needs a partner." },
  { id: "raid", title: "The raid", text: "One night, hooded raiders hit Soltopia. They wrecked the mentors' homes and rugged the islanders. On every door, they left a small gold mask." },
  { id: "mentors", title: "The mentors", text: "Each world has a mentor. Learn their lessons, then beat them in the Arena to prove you're ready." },
  { id: "mountain", title: "Rug Mountain", text: "The raiders hide on Rug Mountain, one lair for each world. Every villain is based on a real crypto rug. Catch one, and its True Story opens." },
  { id: "summit", title: "The summit", text: "At the top, the Shadow Syndicate guards the gate. But who sent them? And who wears the gold masks? Nobody knows. Yet." },
  { id: "play", title: "How to play", text: "Learn in lessons, fight in the Arena, then climb the mountain. You earn $TOPIA as you go, and each islander's strength follows the live market." },
];
