// $TOPIA, the island's money (owner, 2026-12-11: "Earn it by playing"). In-game only: no real money,
// never bought, never described as worth money (master brief, section 4). Players earn $TOPIA coins
// and chests by playing, open the chests, and spend $TOPIA in the island store.
// Amounts are a first proposal; the owner can change them here.

export type ChestSize = "small" | "medium" | "large";

export const CHESTS: Record<ChestSize, { name: string; topia: number; closed: string; open: string }> = {
  small: { name: "Palm basket", topia: 25, closed: "/art/flat/shop/chest_small_closed.webp", open: "/art/flat/shop/chest_small_open.webp" },
  medium: { name: "Driftwood chest", topia: 60, closed: "/art/flat/shop/chest_medium_closed.webp", open: "/art/flat/shop/chest_medium_open.webp" },
  large: { name: "Coral chest", topia: 150, closed: "/art/flat/shop/chest_large_closed.webp", open: "/art/flat/shop/chest_large_open.webp" },
};

/** How you earn $TOPIA (shown in the shop, so players know). */
export const EARN = {
  missionFirstClear: 10,
  conquer: 5,
  rivalPlayed: 5,
} as const;

export const EARN_RULES: { what: string; get: string }[] = [
  { what: "Clear a mission for the first time", get: `${EARN.missionFirstClear} $TOPIA` },
  { what: "Pass its real market challenge", get: `+${EARN.conquer} $TOPIA` },
  { what: "Finish the Daily Quest", get: "a Palm basket" },
  { what: "Play the Daily Rival", get: `${EARN.rivalPlayed} $TOPIA, and a Driftwood chest if you win` },
  { what: "Pass a CoinGecko Challenge", get: "a Coral chest" },
];

export type Chest = { id: string; size: ChestSize; from: string; at: string; openedAt?: string };
export type TopiaState = { balance: number; earned: number; chests: Chest[]; owned: string[] };

export const emptyTopia = (): TopiaState => ({ balance: 0, earned: 0, chests: [], owned: [] });

export function readTopia(raw: unknown): TopiaState {
  const r = (raw ?? {}) as Partial<TopiaState>;
  return {
    balance: typeof r.balance === "number" && r.balance >= 0 ? r.balance : 0,
    earned: typeof r.earned === "number" ? r.earned : 0,
    chests: Array.isArray(r.chests) ? r.chests.filter((c) => c && typeof c.id === "string" && c.size in CHESTS) : [],
    owned: Array.isArray(r.owned) ? r.owned.filter((x) => typeof x === "string") : [],
  };
}

export type TopiaGain = { topia: number; chest: ChestSize | null };

/** Adds coins and/or a chest. A chest id is unique per source, so one source never pays twice. */
export function grant(t: TopiaState, gain: TopiaGain, source: string, now: Date): TopiaState {
  const chests = gain.chest && !t.chests.some((c) => c.id === source) ? [...t.chests, { id: source, size: gain.chest, from: source, at: now.toISOString() }] : t.chests;
  return { ...t, balance: t.balance + gain.topia, earned: t.earned + gain.topia, chests };
}

/** Opens an earned chest: its $TOPIA goes to the balance. Opening twice does nothing. */
export function openChest(t: TopiaState, id: string, now: Date): { state: TopiaState; topia: number } {
  const c = t.chests.find((x) => x.id === id);
  if (!c || c.openedAt) return { state: t, topia: 0 };
  const topia = CHESTS[c.size].topia;
  return {
    state: { ...t, balance: t.balance + topia, earned: t.earned + topia, chests: t.chests.map((x) => (x.id === id ? { ...x, openedAt: now.toISOString() } : x)) },
    topia,
  };
}

/** Buys a store item with $TOPIA. Fails (no change) without enough $TOPIA or if already owned. */
export function buy(t: TopiaState, itemId: string, price: number): { state: TopiaState; ok: boolean } {
  if (t.owned.includes(itemId) || price < 0 || t.balance < price) return { state: t, ok: false };
  return { state: { ...t, balance: t.balance - price, owned: [...t.owned, itemId] }, ok: true };
}

export const unopened = (t: TopiaState) => t.chests.filter((c) => !c.openedAt);
