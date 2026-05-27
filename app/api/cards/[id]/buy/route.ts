import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { verifyToken, extractToken } from "@/app/lib/auth";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const token = extractToken(req);
    if (!token) return NextResponse.json({ error: "未登录" }, { status: 401 });
    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: "登录已过期" }, { status: 401 });

    const { id: cardId } = await params;
    const { quantity } = await req.json();

    if (!quantity || quantity < 1 || !Number.isInteger(quantity)) {
      return NextResponse.json({ error: "买入数量须为正整数" }, { status: 400 });
    }

    const [card, user] = await Promise.all([
      prisma.card.findUnique({ where: { id: cardId } }),
      prisma.user.findUnique({ where: { id: payload.userId } }),
    ]);

    if (!card || !card.isActive) return NextResponse.json({ error: "卡片不存在或已下架" }, { status: 404 });
    if (!user) return NextResponse.json({ error: "用户不存在" }, { status: 404 });

    const totalCost = quantity * card.currentPrice;
    if (user.points < totalCost) {
      return NextResponse.json({ error: "积分不足" }, { status: 400 });
    }

    const holding = await prisma.holding.findUnique({
      where: { userId_cardId: { userId: payload.userId, cardId } },
    });
    const oldQty = holding?.quantity ?? 0;
    const oldAvg = holding?.avgCost ?? 0;
    const newQty = oldQty + quantity;
    const newAvg = Math.round((oldQty * oldAvg + quantity * card.currentPrice) / newQty);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: payload.userId },
        data: { points: { decrement: totalCost } },
      }),
      prisma.holding.upsert({
        where: { userId_cardId: { userId: payload.userId, cardId } },
        create: { userId: payload.userId, cardId, quantity, avgCost: card.currentPrice },
        update: { quantity: newQty, avgCost: newAvg },
      }),
      prisma.transaction.create({
        data: {
          userId: payload.userId,
          cardId,
          type: "BUY",
          quantity,
          pricePerUnit: card.currentPrice,
          totalAmount: totalCost,
        },
      }),
    ]);

    const updatedUser = await prisma.user.findUnique({ where: { id: payload.userId } });
    return NextResponse.json({ balance: updatedUser!.points, quantity: newQty, avgCost: newAvg });
  } catch {
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
