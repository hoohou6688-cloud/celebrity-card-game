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
      return NextResponse.json({ error: "卖出数量须为正整数" }, { status: 400 });
    }

    const card = await prisma.card.findUnique({ where: { id: cardId } });
    if (!card || !card.isActive) return NextResponse.json({ error: "卡片不存在或已下架" }, { status: 404 });

    const holding = await prisma.holding.findUnique({
      where: { userId_cardId: { userId: payload.userId, cardId } },
    });
    if (!holding || holding.quantity < quantity) {
      return NextResponse.json({ error: "持仓不足" }, { status: 400 });
    }

    const totalRevenue = quantity * card.currentPrice;
    const newQty = holding.quantity - quantity;

    await prisma.$transaction([
      prisma.user.update({
        where: { id: payload.userId },
        data: { points: { increment: totalRevenue } },
      }),
      newQty === 0
        ? prisma.holding.delete({ where: { id: holding.id } })
        : prisma.holding.update({
            where: { id: holding.id },
            data: { quantity: newQty },
          }),
      prisma.transaction.create({
        data: {
          userId: payload.userId,
          cardId,
          type: "SELL",
          quantity,
          pricePerUnit: card.currentPrice,
          totalAmount: totalRevenue,
        },
      }),
    ]);

    const updatedUser = await prisma.user.findUnique({ where: { id: payload.userId } });
    return NextResponse.json({ balance: updatedUser!.points, quantity: newQty });
  } catch {
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
