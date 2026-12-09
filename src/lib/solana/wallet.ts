"use client";
// Optional wallet connection through the Wallet Standard (Phantom, Solflare,
// Backpack and others implement it). Devnet only. No keys ever touch the app:
// the wallet signs, we only see the public address and the signature.
import type { Wallet, WalletAccount } from "@wallet-standard/base";
import {
  appendTransactionMessageInstruction,
  address,
  compileTransaction,
  createSolanaRpc,
  createTransactionMessage,
  getBase58Decoder,
  getTransactionEncoder,
  pipe,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
} from "@solana/kit";
import { getAddMemoInstruction } from "@solana-program/memo";

export const DEVNET = "solana:devnet";
const RPC_URL = "https://api.devnet.solana.com";

type ConnectFeature = { connect: (input?: { silent?: boolean }) => Promise<{ accounts: readonly WalletAccount[] }> };
type DisconnectFeature = { disconnect: () => Promise<void> };
type SignTxFeature = {
  signTransaction: (...inputs: { account: WalletAccount; transaction: Uint8Array; chain?: string }[]) => Promise<readonly { signedTransaction: Uint8Array }[]>;
};

const feature = <T>(w: Wallet, name: string) => (w.features as Record<string, unknown>)[name] as T | undefined;

/** Wallets in this browser that can connect and sign Solana transactions. */
export async function listWallets(): Promise<Wallet[]> {
  const { getWallets } = await import("@wallet-standard/app");
  return getWallets()
    .get()
    .filter((w) => w.chains.some((c) => c.startsWith("solana:")) && feature(w, "standard:connect") && feature(w, "solana:signTransaction"));
}

export async function onWalletsChanged(cb: () => void): Promise<() => void> {
  const { getWallets } = await import("@wallet-standard/app");
  const api = getWallets();
  const a = api.on("register", cb);
  const b = api.on("unregister", cb);
  return () => {
    a();
    b();
  };
}

export async function connect(w: Wallet): Promise<WalletAccount> {
  const { accounts } = await feature<ConnectFeature>(w, "standard:connect")!.connect();
  if (!accounts[0]) throw new Error("The wallet didn't share an account.");
  return accounts[0];
}

export async function disconnect(w: Wallet | undefined) {
  if (w) await feature<DisconnectFeature>(w, "standard:disconnect")?.disconnect();
}

export async function findAccount(walletName: string, addr: string): Promise<{ wallet: Wallet; account: WalletAccount } | null> {
  const w = (await listWallets()).find((x) => x.name === walletName);
  if (!w) return null;
  const account = w.accounts.find((a) => a.address === addr) ?? (await connect(w));
  return account.address === addr ? { wallet: w, account } : null;
}

/**
 * Writes a memo to Solana devnet, signed and paid by the player's wallet.
 * Returns the transaction signature once confirmed.
 */
export async function recordMemo(w: Wallet, account: WalletAccount, memo: string, onStep?: (s: string) => void): Promise<string> {
  const rpc = createSolanaRpc(RPC_URL);
  const payer = address(account.address);

  const balance = await rpc.getBalance(payer, { commitment: "confirmed" }).send();
  if (balance.value === BigInt(0)) throw new NeedsDevnetSol();

  onStep?.("Preparing");
  const { value: latest } = await rpc.getLatestBlockhash({ commitment: "confirmed" }).send();
  const message = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayer(payer, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(latest, m),
    (m) => appendTransactionMessageInstruction(getAddMemoInstruction({ memo }), m),
  );
  const unsigned = new Uint8Array(getTransactionEncoder().encode(compileTransaction(message)));

  onStep?.("Waiting for your wallet");
  const [{ signedTransaction }] = await feature<SignTxFeature>(w, "solana:signTransaction")!.signTransaction({ account, transaction: unsigned, chain: DEVNET });

  // The fee payer's signature is the transaction id: bytes 1..65 of the wire format (1 signature).
  const signature = getBase58Decoder().decode(signedTransaction.slice(1, 65));

  onStep?.("Sending to Solana devnet");
  const b64 = btoa(String.fromCharCode(...signedTransaction)) as Parameters<typeof rpc.sendTransaction>[0];
  await rpc.sendTransaction(b64, { encoding: "base64", preflightCommitment: "confirmed" }).send();

  onStep?.("Confirming");
  for (let i = 0; i < 30; i++) {
    const { value } = await rpc.getSignatureStatuses([signature as Parameters<typeof rpc.getSignatureStatuses>[0][number]]).send();
    const st = value[0];
    if (st?.err) throw new Error("The transaction failed on devnet.");
    if (st && (st.confirmationStatus === "confirmed" || st.confirmationStatus === "finalized")) return signature;
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("Not confirmed yet. Check the explorer in a minute.");
}

export class NeedsDevnetSol extends Error {
  constructor() {
    super("This wallet has no devnet SOL to pay the (free, test-network) fee.");
  }
}
