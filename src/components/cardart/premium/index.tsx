// Premium lesson-card pictures (owner, 2026-12-10: "push code harder"). One scene per idea, built
// on kit.tsx + objects.tsx. Each picture gets its own id prefix so gradients and filters never clash.
"use client";
import { useId } from "react";
import { Canvas } from "./kit";
import * as A from "./scenesA";
import * as B from "./scenesB";
import type { PProps, PScene } from "./scenesA";

export const PREMIUM = {
  eras: A.eras,
  jobs: A.jobs,
  bankLedger: A.bankLedger,
  p2p: A.p2p,
  ledgerNet: A.ledgerNet,
  lockKey: A.lockKey,
  coinCloud: A.coinCloud,
  swing: A.swing,
  blocks: A.blocks,
  lookup: A.lookup,
  nodes: A.nodes,
  validators: A.validators,
  wrongSend: A.wrongSend,
  capJar: A.capJar,
  mining: A.mining,
  slices: A.slices,
  contract: B.contract,
  machine: B.machine,
  appStack: B.appStack,
  gas: B.gas,
  speed: B.speed,
  balance: B.balance,
  stake: B.stake,
  nativeCoins: B.nativeCoins,
  tokens: B.tokens,
  peg: B.peg,
  priceTag: B.priceTag,
  supply: B.supply,
  marketCap: B.marketCap,
  crackSign: B.crackSign,
  maskTrail: B.maskTrail,
  coaster: B.coaster,
  steps: B.steps,
  trophy: B.trophy,
} satisfies Record<string, PScene>;

export type PremiumName = keyof typeof PREMIUM;
export type { PProps };

export function PremiumArt({ scene, props = {}, label }: { scene: PremiumName; props?: PProps; label: string }) {
  const u = "p" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const S = PREMIUM[scene];
  return (
    <Canvas u={u} label={label}>
      <S {...props} />
    </Canvas>
  );
}
