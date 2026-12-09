// Checks a Solana transaction is a valid Soltopia achievement record. Pure:
// takes the JSON-RPC getTransaction (jsonParsed) result, so it is unit-tested
// without a network. A valid record is a confirmed, successful transaction
// that the claimed wallet signed and paid for, carrying exactly the expected
// SPL Memo text.

export const MEMO_PROGRAM_ID = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";
export const BASE58 = /^[1-9A-HJ-NP-Za-km-z]+$/;
export const isAddress = (s: unknown): s is string => typeof s === "string" && s.length >= 32 && s.length <= 44 && BASE58.test(s);
export const isSignature = (s: unknown): s is string => typeof s === "string" && s.length >= 64 && s.length <= 88 && BASE58.test(s);

type ParsedIx = { programId?: string; program?: string; parsed?: unknown };
type AccountKey = { pubkey: string; signer: boolean; writable?: boolean };
export type ParsedTx = {
  slot?: number;
  blockTime?: number | null;
  meta: { err: unknown } | null;
  transaction: { signatures: string[]; message: { accountKeys: AccountKey[]; instructions: ParsedIx[] } };
} | null;

export type VerifyResult = { ok: true; slot: number | null; blockTime: number | null } | { ok: false; reason: string };

export function verifyAchievementTx(tx: ParsedTx, expect: { signature: string; wallet: string; memo: string }): VerifyResult {
  if (!tx) return { ok: false, reason: "Transaction not found on devnet (yet). It can take a few seconds to confirm." };
  if (!tx.meta) return { ok: false, reason: "Transaction has no status." };
  if (tx.meta.err) return { ok: false, reason: "Transaction failed on-chain." };
  if (tx.transaction.signatures[0] !== expect.signature) return { ok: false, reason: "Signature doesn't match." };
  const payer = tx.transaction.message.accountKeys[0];
  if (!payer || payer.pubkey !== expect.wallet || !payer.signer) return { ok: false, reason: "This wallet didn't sign and pay for the transaction." };
  const memos = tx.transaction.message.instructions.filter((i) => i.programId === MEMO_PROGRAM_ID);
  if (!memos.some((i) => i.parsed === expect.memo)) return { ok: false, reason: "The transaction doesn't carry this achievement's memo." };
  return { ok: true, slot: tx.slot ?? null, blockTime: tx.blockTime ?? null };
}

export const explorerTx = (signature: string) => `https://explorer.solana.com/tx/${signature}?cluster=devnet`;
