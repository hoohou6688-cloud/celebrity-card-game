"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Holding {
  cardId: string;
  cardName: string;
  cardPrice: number;
  quantity: number;
  avgCost: number;
  totalValue: number;
  totalCost: number;
  pnl: number;
}

interface Transaction {
  id: string;
  cardId: string;
  type: "BUY" | "SELL";
  quantity: number;
  pricePerUnit: number;
  totalAmount: number;
  createdAt: string;
  card: { name: string };
}

interface UserData {
  username: string;
  points: number;
  signedToday: boolean;
  holdings: Holding[];
}

export default function DashboardPage() {
  const [user, setUser] = useState<UserData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [signInMsg, setSignInMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) { router.push("/login"); return; }
    Promise.all([
      fetch("/api/users/me", { headers: { Authorization: `Bearer ${token}` } }),
      fetch("/api/users/me/transactions", { headers: { Authorization: `Bearer ${token}` } }),
    ])
      .then(async ([r1, r2]) => {
        if (!r1.ok) { router.push("/login"); return; }
        const d1 = await r1.json();
        const d2 = await r2.json();
        setUser(d1);
        setTransactions(d2);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [router]);

  const signIn = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    const res = await fetch("/api/sign-in", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.ok) {
      setSignInMsg(`签到成功！获得 ${data.points} 积分`);
      setUser((prev) => (prev ? { ...prev, points: data.balance, signedToday: true } : prev));
    } else {
      setSignInMsg(data.error || "签到失败");
    }
  };

  if (loading) return <div className="text-center py-20 text-zinc-400">加载中...</div>;
  if (!user) return null;

  const totalHoldingsValue = user.holdings.reduce((s, h) => s + h.totalValue, 0);
  const totalPnl = user.holdings.reduce((s, h) => s + h.pnl, 0);

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-zinc-900 mb-6">我的账户</h1>

      {/* Balance & Sign-in */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm text-zinc-400">可用积分</p>
            <p className="text-3xl font-bold text-zinc-900">{user.points}</p>
          </div>
          <button
            onClick={signIn}
            disabled={user.signedToday}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              user.signedToday
                ? "bg-zinc-100 text-zinc-400 cursor-not-allowed"
                : "bg-blue-600 text-white hover:bg-blue-700"
            }`}
          >
            {user.signedToday ? "今日已签到" : "每日签到 (+100)"}
          </button>
        </div>
        {signInMsg && (
          <p className={`text-sm ${signInMsg.includes("成功") ? "text-green-600" : "text-red-500"}`}>
            {signInMsg}
          </p>
        )}
        <div className="flex gap-6 mt-4 pt-4 border-t border-zinc-100 text-sm">
          <div>
            <span className="text-zinc-400">持仓市值</span>
            <span className="ml-2 font-semibold text-zinc-900">{totalHoldingsValue} 积分</span>
          </div>
          <div>
            <span className="text-zinc-400">浮动盈亏</span>
            <span className={`ml-2 font-semibold ${totalPnl >= 0 ? "text-green-600" : "text-red-500"}`}>
              {totalPnl >= 0 ? "+" : ""}{totalPnl} 积分
            </span>
          </div>
        </div>
      </div>

      {/* Holdings */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6 mb-6">
        <h2 className="font-semibold text-zinc-900 mb-4">持仓</h2>
        {user.holdings.length === 0 ? (
          <p className="text-sm text-zinc-400">暂无持仓，去<Link href="/" className="text-blue-600 hover:underline">首页</Link>买卡</p>
        ) : (
          <div className="space-y-3">
            {user.holdings.map((h) => (
              <Link
                key={h.cardId}
                href={`/card/${h.cardId}`}
                className="flex items-center justify-between p-3 bg-zinc-50 rounded-lg hover:bg-zinc-100"
              >
                <div>
                  <p className="font-medium text-zinc-900">{h.cardName}</p>
                  <p className="text-xs text-zinc-400">
                    均价 {h.avgCost} · 持有 {h.quantity} 张
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-zinc-900">{h.totalValue} 积分</p>
                  <p className={`text-xs ${h.pnl >= 0 ? "text-green-600" : "text-red-500"}`}>
                    {h.pnl >= 0 ? "+" : ""}{h.pnl}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Transactions */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6">
        <h2 className="font-semibold text-zinc-900 mb-4">最近交易</h2>
        {transactions.length === 0 ? (
          <p className="text-sm text-zinc-400">暂无交易记录</p>
        ) : (
          <div className="space-y-2 text-sm">
            {transactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between py-2 border-b border-zinc-50 last:border-0">
                <div>
                  <span className={`font-medium ${tx.type === "BUY" ? "text-green-600" : "text-red-500"}`}>
                    {tx.type === "BUY" ? "买入" : "卖出"}
                  </span>
                  <span className="text-zinc-600 ml-2">{tx.card.name}</span>
                  <span className="text-zinc-400 ml-2">
                    {tx.quantity}张 × {tx.pricePerUnit}积分
                  </span>
                </div>
                <div className="text-right">
                  <p className="font-medium text-zinc-900">{tx.totalAmount} 积分</p>
                  <p className="text-xs text-zinc-400">
                    {new Date(tx.createdAt).toLocaleString("zh-CN")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
