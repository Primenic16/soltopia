// Rug Mountain (owner-approved story, docs/STORY.md, 2026-12-13). Raiders wrecked the mentors' homes and rugged
// the islanders. Beat a world's mentor in the Arena and their villain's lair opens on Rug Mountain. Beat all six,
// and the Shadow Syndicate guards the fortress at the summit. Behind them waits the big boss, The Masked Council.
// (Satoshi was removed by the owner on 2026-12-13; his question set is archived in content/villains/archive/.)
//
// Villains are made up. Each is inspired by a real crypto disaster, told on a "True Story" card after the win:
// facts only, word for word from docs/STORY.md (fact-checked: docs/curriculum/STORY_FACTCHECK_2026-12-13.md), each with source links. No jokes about real
// people, no made-up quotes. If a case changes, update the card and STORY.md together.
//
// Art isn't made yet. The game shows a silhouette until a file is listed in VILLAIN_ART_READY or LAIRS_READY
// (after image QC), at the paths below.

export type VillainId = "nocoin" | "vault-ghost" | "rug-rascal" | "stable-wizard" | "yield-baron" | "exchange-king" | "syndicate" | "mastermind";

export type Source = { label: string; url: string };
export type TrueStory = { title: string; text: string[]; sources: Source[] };

export type Villain = {
  id: VillainId;
  name: string;
  /** A few words under the name. */
  title: string;
  /** "lair": one per world, opens when that world's mentor is beaten. "gate": the Syndicate, all six lairs beaten.
   *  "boss": the Masked Council, the Syndicate beaten. */
  kind: "lair" | "gate" | "boss";
  /** The world whose mentor opens the lair (lairs only). */
  world?: string;
  trick: string;
  lair: string;
  /** What the fight tests. */
  lesson: string;
  /** The True Story card after the first win. The Syndicate (the gate) has none: the Bybit card comes after the boss. */
  story?: TrueStory;
};

export const VILLAINS: Villain[] = [
  {
    id: "nocoin",
    name: "Queen Nocoin",
    title: "The fake-coin queen",
    kind: "lair",
    world: "crypto-basics",
    trick: "Sells a \"coin\" that has no real blockchain at all.",
    lair: "A glittering fake palace made of cardboard.",
    lesson: "A real coin has a public chain anyone can check.",
    story: {
      title: "OneCoin (2014–2017)",
      text: ["Investors put in more than $4 billion. US prosecutors said OneCoin \"lacked a true blockchain\". Its founder Ruja Ignatova disappeared in 2017, was added to the FBI's Ten Most Wanted list in June 2022, and is still wanted by the FBI."],
      sources: [
        { label: "US DOJ (S.D. New York): charges, 2019", url: "https://www.justice.gov/usao-sdny/pr/manhattan-us-attorney-announces-charges-against-leaders-onecoin-multibillion-dollar" },
        { label: "FBI: Ten Most Wanted, Ruja Ignatova", url: "https://www.fbi.gov/wanted/topten/ruja-ignatova" },
        { label: "NBC News, June 2022", url: "https://www.nbcnews.com/politics/justice-department/cryptoqueen-now-one-fbis-10-wanted-rcna36139" },
      ],
    },
  },
  {
    id: "vault-ghost",
    name: "The Vault Ghost",
    title: "Empties vaults unseen",
    kind: "lair",
    world: "wallets-safety",
    trick: "Empties a giant exchange vault, and nobody sees him do it.",
    lair: "A dusty, empty vault with an open door.",
    lesson: "\"Not your keys, not your coins.\"",
    story: {
      title: "Mt. Gox (2014)",
      text: ["Once the biggest bitcoin exchange, it filed for bankruptcy saying about 850,000 BTC were missing, around 750,000 of them customers'. About 200,000 BTC were found again in March 2014. No one has been convicted of the theft. In 2023, the US Justice Department charged two Russian nationals with laundering about 647,000 of the stolen bitcoins."],
      sources: [
        { label: "TechCrunch, 28 February 2014", url: "https://techcrunch.com/2014/02/28/mt-gox-files-for-bankruptcy/" },
        { label: "US DOJ: charges, June 2023", url: "https://www.justice.gov/opa/pr/russian-nationals-charged-hacking-one-cryptocurrency-exchange-and-illicitly-operating-another" },
      ],
    },
  },
  {
    id: "rug-rascal",
    name: "The Rug Rascal",
    title: "Hype in, money out",
    kind: "lair",
    world: "market-fundamentals",
    trick: "Launches a hype token that you can buy but never sell, then vanishes with the money.",
    lair: "A carnival tent with one rug on the floor.",
    lesson: "Check whether you can sell and whether the liquidity is real. Hype is not value.",
    story: {
      title: "The \"Squid Game\" token (2021)",
      text: ["In late October 2021 it rose from about one cent to over $2,800 in about a week. Then it crashed to nearly zero in minutes, and its anonymous creators vanished with an estimated $3.38 million. They were never identified. It had no link to Netflix."],
      sources: [
        { label: "CoinDesk, 1 November 2021", url: "https://www.coindesk.com/markets/2021/11/01/squid-game-token-crashes-developers-say-theyve-left-the-project/" },
        { label: "Fortune, 1 November 2021", url: "https://fortune.com/2021/11/01/squid-game-crypto-collapse-scam/" },
        { label: "Gizmodo, November 2021", url: "https://gizmodo.com/squid-game-cryptocurrency-scammers-make-off-with-2-1-m-1847972824" },
      ],
    },
  },
  {
    id: "stable-wizard",
    name: "The Stable Wizard",
    title: "Always $1, by magic",
    kind: "lair",
    world: "reading-charts",
    trick: "Promises a coin that always stays at $1, held up by magic.",
    lair: "A tower balanced on a coin that is cracking.",
    lesson: "Read the depeg on the chart, and recognise a death spiral.",
    story: {
      title: "Terra/LUNA (May 2022)",
      text: ["TerraUSD lost its $1 peg and LUNA collapsed, wiping out about $40 billion. Co-founder Do Kwon pleaded guilty to fraud in August 2025 and was sentenced to 15 years on 11 December 2025."],
      sources: [
        { label: "NBC News, 11 December 2025", url: "https://www.nbcnews.com/world/asia/crypto-founder-kwon-sentenced-15-years-prison-40-billion-collapse-rcna248790" },
        { label: "Fortune, 12 December 2025", url: "https://fortune.com/2025/12/12/judge-tells-notorious-crypto-scammer-you-have-been-bitten-by-the-crypto-bug-in-handing-down-15-year-sentence/" },
      ],
    },
  },
  {
    id: "yield-baron",
    name: "The Yield Baron",
    title: "Safe returns, locked doors",
    kind: "lair",
    world: "risk-strategy",
    trick: "Promises sky-high \"safe\" interest, then freezes everyone's withdrawals.",
    lair: "A bank with a giant locked door and a \"Withdrawals paused\" sign.",
    lesson: "Too-good returns mean hidden risk.",
    story: {
      title: "Celsius (2022)",
      text: ["The lending platform froze withdrawals in June 2022. Founder Alex Mashinsky pleaded guilty to fraud in December 2024 and was sentenced to 12 years in May 2025."],
      sources: [{ label: "US DOJ (S.D. New York), 8 May 2025", url: "https://www.justice.gov/usao-sdny/pr/founder-celsius-sentenced-12-years-fraud-and-market-manipulation" }],
    },
  },
  {
    id: "exchange-king",
    name: "The Exchange King",
    title: "A shiny throne, an empty vault",
    kind: "lair",
    world: "solana-onchain",
    trick: "Runs a shiny exchange and secretly spends the customers' money.",
    lair: "A golden throne room where the vault behind the throne is empty.",
    lesson: "Proof of reserves, and why on-chain transparency matters.",
    story: {
      title: "FTX (2022)",
      text: ["The exchange collapsed in November 2022. Founder Sam Bankman-Fried was convicted on all seven counts in November 2023 and sentenced to 25 years in March 2024. The judge found customers were defrauded of $8 billion. An appeals court upheld the conviction in June 2026."],
      sources: [
        { label: "Bloomberg, 28 March 2024", url: "https://www.bloomberg.com/news/articles/2024-03-28/bankman-fried-is-sentenced-to-25-years-in-prison" },
        { label: "NPR, 28 March 2024", url: "https://www.npr.org/2024/03/28/1241210300/sam-bankman-fried-ftx-sentencing-crimes-crypto-mogul-greed" },
        { label: "The Block: appeal, 12 June 2026", url: "https://www.theblock.co/news/markets/2026-06-12-appeals-court-rejects-sam-bankman-frieds-bid-for-new-trial-in-ftx-fraud-case-404637" },
      ],
    },
  },
  {
    id: "syndicate",
    name: "The Shadow Syndicate",
    title: "They don't rug. They break in.",
    kind: "gate",
    trick: "A fake screen tricks the signers, and the cold wallet is emptied.",
    lair: "The gates of a dark fortress at the mountain top, full of screens.",
    lesson: "Phishing, blind signing, checking what you sign and cold-wallet safety.",
  },
  {
    id: "mastermind",
    name: "The Masked Council",
    title: "They paid for every raid",
    kind: "boss",
    trick: "The greedy corporate elite who paid for every raid and command the Syndicate, faces hidden behind masks.",
    lair: "The fortress's top chamber, a wall of screens showing every theft from the 6 lairs.",
    lesson: "All six worlds, plus the hacker topics.",
    story: {
      title: "The Bybit hack (21 February 2025)",
      text: [
        "About $1.5 billion in ETH was stolen, the largest crypto theft on record. The FBI attributed it to North Korea, to a group it calls TraderTraitor (part of the wider Lazarus network).",
        "According to Safe and its investigators, the attackers compromised a Safe{Wallet} developer's computer and swapped in malicious code that tricked the signers. The same network was linked by the FBI to the 2022 Ronin bridge hack (about $620 million).",
      ],
      sources: [
        { label: "FBI public service announcement I-022625-PSA, 26 February 2025", url: "https://www.ic3.gov/PSA/2025/psa250226" },
        { label: "Safe Ecosystem Foundation statement", url: "https://safe.global/blog/safe-ecosystem-foundation-statement" },
        { label: "NBC News, February 2025", url: "https://www.nbcnews.com/tech/tech-news/fbi-says-north-korea-was-responsible-15-billion-bybit-hack-rcna193944" },
        { label: "Blockworks: FBI on the Ronin hack, April 2022", url: "https://blockworks.co/news/fbi-says-north-korea-behind-625m-ronin-hack" },
      ],
    },
  },
];

export const villain = (id: string | null | undefined) => VILLAINS.find((v) => v.id === id);
export const LAIR_VILLAINS = VILLAINS.filter((v) => v.kind === "lair");
export const villainOfWorld = (world: string) => LAIR_VILLAINS.find((v) => v.world === world);

/** What the mentor says on your first win, when their villain's lair opens (docs/STORY.md). */
export const MENTOR_SENDOFF = "Now you're ready. Go up the mountain.";

// ---------- Art slots (designer). Listed here only after image QC; until then a silhouette shows. ----------
/** Where each villain's face sits in its ready.webp (percent of width, percent of height, face box as percent of
 *  height), for the small square face in the fight header. Measured by eye on a contact sheet, 2026-12-13. */
export const HEAD_CROP: Record<VillainId, [x: number, y: number, size: number]> = {
  "exchange-king": [45, 21, 18],
  mastermind: [47, 28, 15],
  nocoin: [57, 31, 19],
  "rug-rascal": [55, 17, 17],
  "stable-wizard": [52, 27, 18],
  syndicate: [50, 18, 15],
  "vault-ghost": [35, 33, 19],
  "yield-baron": [45, 18, 17],
};

export type VillainPose = "ready" | "think" | "hit" | "ko" | "win";
export const villainArt = (id: VillainId, pose: VillainPose) => `/art/flat/villains/${id}/battle/${pose}.webp`;
export const lairArt = (id: VillainId) => `/art/flat/arena/lairs/${id}.webp`;
/** Poses that passed QC, per villain. The other poses fall back to "ready"; a villain not listed keeps its code stand-in.
 *  Ready poses for 7 (designer creator-heads a708b4c3, Nocoin and the Wizard fixed in feadd79c; image QC passed all 7,
 *  2026-12-13). The Masked Council waits on the owner's OK. */
export const VILLAIN_ART_READY: Partial<Record<VillainId, VillainPose[]>> = {
  nocoin: ["ready"],
  "vault-ghost": ["ready"],
  "rug-rascal": ["ready"],
  "stable-wizard": ["ready"],
  "yield-baron": ["ready"],
  "exchange-king": ["ready"],
  syndicate: ["ready"],
  // Owner OK'd the masks 2026-12-13; QC passed ready and think (3eb1abd5). hit is held for a background haze.
  mastermind: ["ready", "think"],
};
/** Lair backgrounds that passed QC. Empty: lairs use the Arena with a dark tint. */
export const LAIRS_READY: VillainId[] = [];
