"use client";
// Optional Solana wallet + on-chain achievement record (devnet). Nothing in
// the game needs a wallet; this only adds a verifiable record for players
// who want one. No keys are handled by the app.
import { useEffect, useState } from "react";
import type { Wallet } from "@wallet-standard/base";
import type { ProgressionState } from "@/lib/progression";
import { progression } from "@/lib/progressionStore";
import { achievementMemo, isEarned, type WorldMastery } from "@/lib/achievements";
import { ACHIEVEMENTS } from "@/content/achievements";
import { explorerTx } from "@/lib/solana/verify";
import { TactileButton } from "@/components/ui";
import { api } from "@/lib/api";

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

export function WalletPanel({ p, mastery }: { p: ProgressionState; mastery: WorldMastery }) {
  const [wallets, setWallets] = useState<Wallet[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<{ text: string; faucet?: boolean } | null>(null);

  useEffect(() => {
    let off: (() => void) | undefined;
    let alive = true;
    void (async () => {
      const w = await import("@/lib/solana/wallet");
      const refresh = async () => alive && setWallets(await w.listWallets());
      await refresh();
      off = await w.onWalletsChanged(() => void refresh());
    })();
    return () => {
      alive = false;
      off?.();
    };
  }, []);

  const doConnect = async (wallet: Wallet) => {
    setError(null);
    setBusy("Connecting");
    try {
      const { connect } = await import("@/lib/solana/wallet");
      const account = await connect(wallet);
      progression.setWallet({ address: account.address, name: wallet.name });
    } catch (e) {
      setError({ text: e instanceof Error ? e.message : "Couldn't connect." });
    } finally {
      setBusy(null);
    }
  };

  const doDisconnect = async () => {
    const w = await import("@/lib/solana/wallet");
    await w.disconnect(wallets?.find((x) => x.name === p.wallet?.name)).catch(() => {});
    progression.setWallet(null);
  };

  const doRecord = async (id: string) => {
    if (!p.wallet) return;
    setError(null);
    setBusy("Preparing");
    try {
      const w = await import("@/lib/solana/wallet");
      const found = await w.findAccount(p.wallet.name, p.wallet.address);
      if (!found) throw new Error(`Open ${p.wallet.name} with the account ${short(p.wallet.address)} and try again.`);
      const memo = achievementMemo(id);
      const signature = await w.recordMemo(found.wallet, found.account, memo, setBusy);
      setBusy("Verifying");
      const res = await fetch(api("/api/achievement/verify"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ achievement: id, wallet: p.wallet.address, signature }) });
      const v = await res.json();
      progression.addProof(id, { wallet: p.wallet.address, signature, cluster: "devnet", memo, verifiedAt: v.ok ? new Date().toISOString() : null });
      if (!v.ok) setError({ text: `Sent, but not verified yet: ${v.reason}` });
    } catch (e) {
      const { NeedsDevnetSol } = await import("@/lib/solana/wallet");
      if (e instanceof NeedsDevnetSol) setError({ text: e.message, faucet: true });
      else setError({ text: e instanceof Error ? e.message : "Something went wrong." });
    } finally {
      setBusy(null);
    }
  };

  const recheck = async (id: string) => {
    const proof = p.proofs[id];
    if (!proof) return;
    setBusy("Verifying");
    const res = await fetch(api("/api/achievement/verify"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ achievement: id, wallet: proof.wallet, signature: proof.signature }) });
    const v = await res.json();
    if (v.ok) progression.addProof(id, { ...proof, verifiedAt: new Date().toISOString() });
    else setError({ text: v.reason });
    setBusy(null);
  };

  const onchain = ACHIEVEMENTS.filter((a) => a.onchain);

  return (
    <div className="wallet">
      <h3>Solana (optional)</h3>
      <p className="wallet__note">
        Connect a wallet to record achievements on Solana <b>devnet</b>, a free test network. No real money, no tokens, and the game never sees your keys.
      </p>

      {p.wallet ? (
        <div className="wallet__row">
          <span>
            {p.wallet.name} · <code>{short(p.wallet.address)}</code>
          </span>
          <TactileButton tone="ghost" onClick={doDisconnect} disabled={Boolean(busy)}>
            Disconnect
          </TactileButton>
        </div>
      ) : wallets === null ? (
        <p className="wallet__note">Looking for wallets…</p>
      ) : wallets.length === 0 ? (
        <p className="wallet__note">
          No Solana wallet found in this browser. If you want one: <a href="https://phantom.com" target="_blank" rel="noreferrer">Phantom</a>,{" "}
          <a href="https://solflare.com" target="_blank" rel="noreferrer">Solflare</a> or <a href="https://backpack.app" target="_blank" rel="noreferrer">Backpack</a>.
        </p>
      ) : (
        <div className="wallet__list">
          {wallets.map((w) => (
            <TactileButton key={w.name} tone="ghost" onClick={() => doConnect(w)} disabled={Boolean(busy)}>
              {w.icon && <img src={w.icon} alt="" width={20} height={20} />} Connect {w.name}
            </TactileButton>
          ))}
        </div>
      )}

      {onchain.map((a) => {
        const proof = p.proofs[a.id];
        const earned = isEarned(a, p, mastery);
        return (
          <div key={a.id} className="wallet__achv">
            <b>{a.title}</b>
            {proof ? (
              <span>
                {proof.verifiedAt ? "✓ Recorded and verified on devnet" : "Sent; not verified yet"} ·{" "}
                <a href={explorerTx(proof.signature)} target="_blank" rel="noreferrer">
                  View on Solana Explorer
                </a>
                {!proof.verifiedAt && (
                  <>
                    {" "}
                    · <button type="button" className="linkish" onClick={() => recheck(a.id)}>Check again</button>
                  </>
                )}
              </span>
            ) : !earned ? (
              <span>Earn it first: {a.description}</span>
            ) : !p.wallet ? (
              <span>Connect a wallet to record it.</span>
            ) : (
              <TactileButton tone="mint" onClick={() => doRecord(a.id)} disabled={Boolean(busy)}>
                {busy ?? "Record on Solana devnet"}
              </TactileButton>
            )}
          </div>
        );
      })}

      {busy && !p.wallet && <p className="wallet__note">{busy}…</p>}
      {error && (
        <p className="wallet__error" role="alert">
          {error.text}{" "}
          {error.faucet && (
            <>
              Get free devnet SOL at{" "}
              <a href="https://faucet.solana.com" target="_blank" rel="noreferrer">
                faucet.solana.com
              </a>{" "}
              (choose devnet), then try again.
            </>
          )}
        </p>
      )}
    </div>
  );
}
