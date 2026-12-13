// Rug Mountain (owner-approved story, docs/STORY.md, 2026-12-13). Raiders wrecked the mentors' homes and rugged
// the islanders. Beat a world's mentor in the Arena and their villain's lair opens on Rug Mountain. Beat all six,
// and the Shadow Syndicate waits at the summit. After them, Satoshi.
//
// Villains are made up. Each is inspired by a real crypto disaster, told on a "True Story" card after the win:
// facts only, word for word from docs/STORY.md, each with source links (checked 2026-12-13). No jokes about real
// people, no made-up quotes. If a case changes, update the card and STORY.md together.
//
// Art isn't made yet. The game shows a silhouette until a file is listed in VILLAIN_ART_READY or LAIRS_READY
// (after image QC), at the paths below.

export type VillainId = "nocoin" | "vault-ghost" | "rug-rascal" | "stable-wizard" | "yield-baron" | "exchange-king" | "syndicate" | "satoshi";

export type Source = { label: string; url: string };
export type TrueStory = { title: string; text: string[]; sources: Source[] };

export type Villain = {
  id: VillainId;
  name: string;
  /** A few words under the name. */
  title: string;
  /** "lair": one per world, opens when that world's mentor is beaten. "summit": all six lairs beaten. "epilogue": the summit beaten. */
  kind: "lair" | "summit" | "epilogue";
  /** The world whose mentor opens the lair (lairs only). */
  world?: string;
  trick: string;
  lair: string;
  /** What the fight tests. */
  lesson: string;
  /** Not for Satoshi, who is not a villain. */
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
      text: ["Investors put in about $4 billion. Its founder Ruja Ignatova disappeared in 2017 and was added to the FBI's Ten Most Wanted list in June 2022. She is still missing."],
      sources: [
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
      text: ["Once the biggest bitcoin exchange, it filed for bankruptcy saying about 850,000 BTC were missing, around 750,000 of them customers'. Who stole them was never fully proven. US prosecutors accused Alexander Vinnik of laundering part of the stolen coins."],
      sources: [
        { label: "TechCrunch, 28 February 2014", url: "https://techcrunch.com/2014/02/28/mt-gox-files-for-bankruptcy/" },
        { label: "US DOJ (N.D. California): Vinnik indictment, 2017", url: "https://www.justice.gov/usao-ndca/pr/russian-national-and-bitcoin-exchange-charged-21-count-indictment-operating-alleged" },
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
      text: ["It launched on 26 October 2021, rose more than 23,000,000% in a week, then crashed to nearly zero in minutes as its anonymous creators cashed out about $3.38 million. It had no link to Netflix."],
      sources: [
        { label: "Gizmodo, November 2021", url: "https://gizmodo.com/squid-game-cryptocurrency-scammers-make-off-with-2-1-m-1847972824" },
        { label: "Cointelegraph, November 2021", url: "https://cointelegraph.com/news/game-over-squid-game-inspired-crypto-scam-collapses-as-price-crashes-from-2-8k-to-zero" },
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
      text: ["The exchange collapsed in November 2022. Founder Sam Bankman-Fried was convicted on all seven counts in November 2023 and sentenced to 25 years in March 2024. The judge found customers were defrauded of $8 billion."],
      sources: [
        { label: "Bloomberg, 28 March 2024", url: "https://www.bloomberg.com/news/articles/2024-03-28/bankman-fried-is-sentenced-to-25-years-in-prison" },
        { label: "NPR, 28 March 2024", url: "https://www.npr.org/2024/03/28/1241210300/sam-bankman-fried-ftx-sentencing-crimes-crypto-mogul-greed" },
      ],
    },
  },
  {
    id: "syndicate",
    name: "The Shadow Syndicate",
    title: "They don't rug. They break in.",
    kind: "summit",
    trick: "A fake screen tricks the signers, and the cold wallet is emptied.",
    lair: "A dark fortress at the mountain top, full of screens.",
    lesson: "All six worlds, plus phishing and signing safety.",
    story: {
      title: "The Bybit hack (21 February 2025)",
      text: [
        "About $1.5 billion in ETH was stolen, the largest crypto theft ever. The FBI attributed it to North Korea (\"TraderTraitor\", also known as the Lazarus Group).",
        "The attackers compromised a Safe{Wallet} developer's computer and swapped in malicious code that tricked the signers. The same group was linked by the FBI to the 2022 Ronin bridge hack (about $620 million).",
      ],
      sources: [
        { label: "FBI public service announcement I-022625-PSA, 26 February 2025", url: "https://www.ic3.gov/PSA/2025/psa250226" },
        { label: "NBC News, February 2025", url: "https://www.nbcnews.com/tech/tech-news/fbi-says-north-korea-was-responsible-15-billion-bybit-hack-rcna193944" },
        { label: "Blockworks: FBI on the Ronin hack, April 2022", url: "https://blockworks.co/news/fbi-says-north-korea-behind-625m-ronin-hack" },
      ],
    },
  },
  {
    id: "satoshi",
    name: "Satoshi",
    title: "Nobody knows who",
    kind: "epilogue",
    trick: "Not a villain. A hooded figure with no face, alone in the Arena.",
    lair: "The Arena, at dusk.",
    lesson: "Bitcoin's history and the whitepaper.",
  },
];

export const villain = (id: string | null | undefined) => VILLAINS.find((v) => v.id === id);
export const LAIR_VILLAINS = VILLAINS.filter((v) => v.kind === "lair");
export const villainOfWorld = (world: string) => LAIR_VILLAINS.find((v) => v.world === world);

/** What the mentor says on your first win, when their villain's lair opens (docs/STORY.md). */
export const MENTOR_SENDOFF = "Now you're ready. Go up the mountain.";
/** Sollie's last line after Satoshi (docs/STORY.md). */
export const SATOSHI_LINE = "Even the one who started it all thinks you're ready.";
export const SATOSHI_BADGE = "Satoshi's Respect";

// ---------- Art slots (designer). Listed here only after image QC; until then a silhouette shows. ----------
export type VillainPose = "ready" | "think" | "hit" | "ko" | "win";
export const villainArt = (id: VillainId, pose: VillainPose) => `/art/flat/villains/${id}/battle/${pose}.webp`;
export const lairArt = (id: VillainId) => `/art/flat/arena/lairs/${id}.webp`;
/** Poses that passed QC, per villain. Empty: no villain art yet. */
export const VILLAIN_ART_READY: Partial<Record<VillainId, VillainPose[]>> = {};
/** Lair backgrounds that passed QC. Empty: lairs use the Arena with a dark tint. */
export const LAIRS_READY: VillainId[] = [];
