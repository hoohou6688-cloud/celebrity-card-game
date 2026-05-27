import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { verifyToken, extractToken } from "@/app/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const token = extractToken(req);
    if (!token) return NextResponse.json({ error: "未登录" }, { status: 401 });
    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: "登录已过期" }, { status: 401 });

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: {
        holdings: { include: { card: true } },
        signIns: { orderBy: { date: "desc" }, take: 1 },
      },
    });
    if (!user) return NextResponse.json({ error: "用户不存在" }, { status: 404 });

    const holdingsWithPnL = user.holdings.map((h) => ({
      id: h.id,
      cardId: h.cardId,
      cardName: h.card.name,
      cardPrice: h.card.currentPrice,
      quantity: h.quantity,
      avgCost: h.avgCost,
      totalValue: h.quantity * h.card.currentPrice,
      totalCost: h.quantity * h.avgCost,
      pnl: h.quantity * (h.card.currentPrice - h.avgCost),
    }));

    const signedToday = user.signIns.length > 0 &&
      new Date(user.signIns[0].date).toDateString() === new Date().toDateString();

    return NextResponse.json({
      id: user.id,
      username: user.username,
      email: user.email,
      points: user.points,
      isAdmin: user.isAdmin,
      signedToday,
      holdings: holdingsWithPnL,
    });
  } catch {
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
