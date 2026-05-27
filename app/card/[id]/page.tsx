"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

interface PriceRecord {
  id: string;
  oldPrice: number;
  newPrice: number;
  reason: string;
  createdAt: string;
}

interface CardData {
  id: string;
  name: string;
  description: string;
  currentPrice: number;
  previousPrice: number;
  priceHistory: PriceRecord[];
}

interface UserHolding {
  quantity: number;
  avgCost: number;
}

export default function CardDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [card, setCard] = useState<CardData | null>(null);
  const [holding, setHolding] = useState<UserHolding | null>(null);
  const [balance, setBalance] = useState<number>(0);
  const [buyQty, setBuyQty] = useState(1);
  const [sellQty, setSellQty] = useState(1);
  const [msg, setMsg] = useState("");
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    fetch(`/api/cards/${id}`)
      .then((r) => r.json())
      .then(setCard)
      .catch(() => {});

    const token = localStorage.getItem("token");
    if (token) {
      setAuthed(true);
      fetch("/api/users/me", { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => r.json())
        .then((data) => {
          setBalance(data.points);
          const h = data.holdings?.find((h: { cardId: string }) => h.cardId === id);
          if (h) setHolding({ quantity: h.quantity, avgCost: h.avgCost });
        })
        .catch(() => {});
    }
  }, [id]);

  const doBuy = async () => {
    const token = localStorage.getItem("token");
    if (!token) { router.push("/login"); return; }
    setMsg("");
    const res = await fetch(`/api/cards/${id}/buy`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ quantity: buyQty }),
    });
    const data = await res.json();
    if (res.ok) {
      setBalance(data.balance);
      setHolding({ quantity: data.quantity, avgCost: data.avgCost });
      setMsg(`买入成功！`);
    } else {
      setMsg(data.error || "买入失败");
    }
  };

  const doSell = async () => {
    const token = localStorage.getItem("token");
    if (!token) { router.push("/login"); return; }
    setMsg("");
    const res = await fetch(`/api/cards/${id}/sell`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ quantity: sellQty }),
    });
    const data = await res.json();
    if (res.ok) {
      setBalance(data.balance);
      if (data.quantity === 0) {
        setHolding(null);
      } else {
        setHolding((prev) => (prev ? { ...prev, quantity: data.quantity } : null));
      }
      setMsg(`卖出成功！`);
    } else {
      setMsg(data.error || "卖出失败");
    }
  };

  if (!card) return <div className="text-center py-20 text-zinc-400">加载中...</div>;

  const change = card.previousPrice > 0
    ? ((card.currentPrice - card.previousPrice) / card.previousPrice * 100)
    : 0;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Card header */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6 mb-6">
        <h1 className="text-2xl font-bold text-zinc-900">{card.name}</h1>
        <p className="text-sm text-zinc-400 mt-1">{card.description || "名人影响力指数卡"}</p>
        <div className="mt-4 flex items-end gap-4">
          <div>
            <p className="text-xs text-zinc-400">当前价格</p>
            <p className="text-3xl font-bold text-zinc-900">{card.currentPrice} <span className="text-base font-normal text-zinc-400">积分</span></p>
          </div>
          <div className={`pb-1 text-lg font-semibold ${change >= 0 ? "text-green-600" : "text-red-500"}`}>
            {change >= 0 ? "+" : ""}{change.toFixed(1)}%
          </div>
        </div>
        {holding && (
          <div className="mt-4 pt-4 border-t border-zinc-100 flex gap-6 text-sm">
            <div>
              <span className="text-zinc-400">我的持仓</span>
              <span className="ml-2 font-semibold">{holding.quantity} 张</span>
            </div>
            <div>
              <span className="text-zinc-400">均价</span>
              <span className="ml-2 font-semibold">{holding.avgCost} 积分</span>
            </div>
            <div>
              <span className="text-zinc-400">浮动盈亏</span>
              <span className={`ml-2 font-semibold ${holding.quantity * (card.currentPrice - holding.avgCost) >= 0 ? "text-green-600" : "text-red-500"}`}>
                {holding.quantity * (card.currentPrice - holding.avgCost) >= 0 ? "+" : ""}
                {holding.quantity * (card.currentPrice - holding.avgCost)} 积分
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Buy/Sell */}
      {authed ? (
        <div className="bg-white rounded-xl border border-zinc-200 p-6 mb-6">
          <div className="text-sm text-zinc-400 mb-3">我的积分: <span className="font-semibold text-zinc-900">{balance}</span></div>
          <div className="flex gap-4">
            <div className="flex-1 border border-green-200 rounded-lg p-4 bg-green-50/30">
              <p className="text-sm font-medium text-green-700 mb-2">买入</p>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={buyQty}
                  onChange={(e) => setBuyQty(Math.max(1, parseInt(e.target.value) || 1))}
                  min={1}
                  className="w-20 border border-zinc-300 rounded px-2 py-1 text-sm"
                />
                <button onClick={doBuy} className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700">
                  买入 ({buyQty * card.currentPrice} 积分)
                </button>
              </div>
            </div>
            <div className="flex-1 border border-red-200 rounded-lg p-4 bg-red-50/30">
              <p className="text-sm font-medium text-red-700 mb-2">卖出</p>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={sellQty}
                  onChange={(e) => setSellQty(Math.max(1, parseInt(e.target.value) || 1))}
                  min={1}
                  max={holding?.quantity || 0}
                  className="w-20 border border-zinc-300 rounded px-2 py-1 text-sm"
                />
                <button onClick={doSell} className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700">
                  卖出 ({sellQty * card.currentPrice} 积分)
                </button>
              </div>
            </div>
          </div>
          {msg && (
            <p className={`mt-3 text-sm ${msg.includes("成功") ? "text-green-600" : "text-red-500"}`}>{msg}</p>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-zinc-200 p-6 mb-6 text-center">
          <p className="text-sm text-zinc-400">
            请先<a href="/login" className="text-blue-600 hover:underline">登录</a>后才能交易
          </p>
        </div>
      )}

      {/* Price History */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6">
        <h2 className="font-semibold text-zinc-900 mb-4">价格变动历史</h2>
        {card.priceHistory.length === 0 ? (
          <p className="text-sm text-zinc-400">暂无调价记录</p>
        ) : (
          <div className="space-y-2 text-sm">
            {card.priceHistory.map((ph) => (
              <div key={ph.id} className="flex items-center justify-between py-2 border-b border-zinc-50 last:border-0">
                <div>
                  <span className="text-zinc-900 font-medium">
                    {ph.oldPrice} → {ph.newPrice}
                  </span>
                  <span className={`ml-2 ${ph.newPrice >= ph.oldPrice ? "text-green-600" : "text-red-500"}`}>
                    {ph.oldPrice > 0 ? `${((ph.newPrice - ph.oldPrice) / ph.oldPrice * 100).toFixed(1)}%` : ""}
                  </span>
                  {ph.reason && <span className="text-zinc-400 ml-2">— {ph.reason}</span>}
                </div>
                <span className="text-xs text-zinc-400">
                  {new Date(ph.createdAt).toLocaleString("zh-CN")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
