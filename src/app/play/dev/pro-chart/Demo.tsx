"use client";
import { useEffect, useState } from "react";
import type { Candle } from "@/lib/market/candles";
import { ProChart } from "@/components/chart/ProChart";
import { api } from "@/lib/api";

export function ProChartDemo() {
  const [{ coin, hidden }, setQ] = useState({ coin: "solana", hidden: false });
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQ({ coin: q.get("coin") ?? "solana", hidden: q.get("hidden") === "1" });
  }, []);
  const [cs, setCs] = useState<Candle[] | null>(null);
  const [picked, setPicked] = useState<number | undefined>();
  useEffect(() => {
    fetch(api(`/api/market/candles?id=${coin}&tf=4h`)).then((r) => r.json()).then((b) => setCs((b.candles ?? []).slice(-12)));
  }, [coin]);
  return (
    <div className="play" data-theme="minimal">
      <main style={{ maxWidth: 420, margin: "0 auto", padding: 16 }}>
        {cs?.length ? <ProChart candles={cs} candleSize="4-hour" coin={coin} coinName={coin[0].toUpperCase() + coin.slice(1)} hidden={hidden && picked === undefined} onPick={picked === undefined ? setPicked : undefined} picked={picked} correct={picked !== undefined ? 3 : undefined} /> : <p>Loading real candles…</p>}
      </main>
    </div>
  );
}
