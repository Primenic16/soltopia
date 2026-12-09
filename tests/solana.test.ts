// On-chain achievement verification against getTransaction (jsonParsed) shapes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyAchievementTx, isAddress, isSignature, MEMO_PROGRAM_ID, type ParsedTx } from "../src/lib/solana/verify.ts";
import { achievementMemo } from "../src/lib/achievements.ts";

const wallet = "9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin";
const signature = "5VERv8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW";
const memo = achievementMemo("market-fundamentals-master");
const tx = (over: { payer?: string; signer?: boolean; memo?: string; err?: unknown; sig?: string } = {}): ParsedTx => ({
  slot: 123,
  blockTime: 1_765_000_000,
  meta: { err: over.err ?? null },
  transaction: {
    signatures: [over.sig ?? signature],
    message: {
      accountKeys: [{ pubkey: over.payer ?? wallet, signer: over.signer ?? true, writable: true }, { pubkey: MEMO_PROGRAM_ID, signer: false }],
      instructions: [{ programId: MEMO_PROGRAM_ID, program: "spl-memo", parsed: over.memo ?? memo }],
    },
  },
});

test("a confirmed memo signed by the wallet verifies", () => {
  const r = verifyAchievementTx(tx(), { signature, wallet, memo });
  assert.deepEqual(r, { ok: true, slot: 123, blockTime: 1_765_000_000 });
});

test("rejects missing, failed, wrong payer, unsigned, wrong memo, wrong signature", () => {
  const e = (t: ParsedTx) => {
    const r = verifyAchievementTx(t, { signature, wallet, memo });
    assert.equal(r.ok, false);
    return r.ok ? "" : r.reason;
  };
  assert.match(e(null), /not found/);
  assert.match(e(tx({ err: { InstructionError: [0, "x"] } })), /failed/);
  assert.match(e(tx({ payer: "11111111111111111111111111111111" })), /didn't sign/);
  assert.match(e(tx({ signer: false })), /didn't sign/);
  assert.match(e(tx({ memo: "soltopia:achievement:v1:something-else" })), /memo/);
  assert.match(e(tx({ sig: "1".repeat(88) })), /Signature/);
});

test("input checks", () => {
  assert.ok(isAddress(wallet));
  assert.ok(!isAddress("not-an-address"));
  assert.ok(isSignature(signature));
  assert.ok(!isSignature("0OIl"));
});
