"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface CardData {
  id: string;
  name: string;
  currentPrice: number;
  isActive: boolean;
}

export default function AdminPage() {
  const [cards, setCards] = useState<CardData[]>([]);
  const [selectedCard, setSelectedCard] = useState<CardData | null>(null);
  const [newPrice, setNewPrice] = useState<number>(0);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");
  const [authed, setAuthed] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) { router.push("/login"); return; }

    fetch("/api/users/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((data) => {
        if (!data.isAdmin) { router.push("/"); return; }
        setAuthed(true);
      })
      .catch(() => router.push("/"));

    fetch("/api/cards")
      .then((r) => r.json())
      .then(setCards)
      .catch(() => {});
  }, [router]);

  const updatePrice = async () => {
    const token = localStorage.getItem("token");
    if (!token || !selectedCard) return;
    setMsg("");
    const res = await fetch(`/api/admin/cards/${selectedCard.id}/price`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ newPrice, reason }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`调价成功：${data.oldPrice} → ${data.newPrice}`);
      setCards((prev) =>
        prev.map((c) =>
          c.id === selectedCard.id ? { ...c, currentPrice: data.newPrice } : c
        )
      );
      setSelectedCard((prev) => (prev ? { ...prev, currentPrice: data.newPrice } : null));
    } else {
      setMsg(data.error || "调价失败");
    }
  };

  if (!authed) return null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-zinc-900 mb-2">管理后台</h1>
      <p className="text-sm text-zinc-400 mb-6">调整名人卡价格</p>

      {/* Card Selection */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6 mb-6">
        <h2 className="font-semibold text-zinc-900 mb-3">选择卡片</h2>
        <div className="space-y-2">
          {cards.map((card) => (
            <button
              key={card.id}
              onClick={() => { setSelectedCard(card); setNewPrice(card.currentPrice); }}
              className={`w-full text-left p-3 rounded-lg border ${
                selectedCard?.id === card.id
                  ? "border-blue-500 bg-blue-50"
                  : "border-zinc-200 hover:border-zinc-300"
              }`}
            >
              <span className="font-medium text-zinc-900">{card.name}</span>
              <span className="text-zinc-400 ml-2">当前: {card.currentPrice} 积分</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Update */}
      {selectedCard && (
        <div className="bg-white rounded-xl border border-zinc-200 p-6">
          <h2 className="font-semibold text-zinc-900 mb-4">
            调整「{selectedCard.name}」价格
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">新价格（积分）</label>
              <input
                type="number"
                value={newPrice}
                onChange={(e) => setNewPrice(Math.max(1, parseInt(e.target.value) || 1))}
                min={1}
                className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">
                调价原因（选填，展示给用户）
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="例如：王思聪上热搜、发新微博"
              />
            </div>
            {msg && (
              <p className={`text-sm ${msg.includes("成功") ? "text-green-600" : "text-red-500"}`}>{msg}</p>
            )}
            <button
              onClick={updatePrice}
              className="w-full bg-red-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-red-700"
            >
              确认调价
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
