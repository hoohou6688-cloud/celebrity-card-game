import Link from "next/link";
import { prisma } from "@/app/lib/prisma";

export default async function HomePage() {
  const cards = await prisma.card.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    include: { priceHistory: { orderBy: { createdAt: "desc" }, take: 1 } },
  });

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-zinc-900 mb-2">名人卡游戏</h1>
        <p className="text-zinc-500">每日签到领积分，投机名人影响力</p>
      </div>

      {cards.length === 0 ? (
        <div className="text-center text-zinc-400 py-20">
          <p className="text-lg mb-2">暂无卡片</p>
          <p className="text-sm">请管理员在数据库中初始化名人卡</p>
        </div>
      ) : (
        <div className="space-y-4">
          {cards.map((card) => {
            const change = card.previousPrice > 0
              ? ((card.currentPrice - card.previousPrice) / card.previousPrice * 100)
              : 0;
            const lastReason = card.priceHistory[0]?.reason || "";

            return (
              <Link
                key={card.id}
                href={`/card/${card.id}`}
                className="block bg-white rounded-xl border border-zinc-200 p-6 hover:border-blue-300 hover:shadow-md transition-all"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-semibold text-zinc-900">{card.name}</h2>
                    <p className="text-sm text-zinc-400 mt-1">
                      {card.description || "名人影响力指数卡"}
                    </p>
                    {lastReason && (
                      <p className="text-xs text-zinc-400 mt-2">
                        最近调价: {lastReason}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-zinc-900">
                      {card.currentPrice} <span className="text-sm font-normal text-zinc-400">积分</span>
                    </div>
                    <div className={`text-sm mt-1 ${change >= 0 ? "text-green-600" : "text-red-500"}`}>
                      {change >= 0 ? "+" : ""}{change.toFixed(1)}%
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <div className="mt-10 text-center text-sm text-zinc-400">
        <p>
          还没有账号？<Link href="/register" className="text-blue-600 hover:underline">立即注册</Link>，每日签到领 100 积分
        </p>
      </div>
    </div>
  );
}
