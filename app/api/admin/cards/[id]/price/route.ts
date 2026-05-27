import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { verifyToken, extractToken } from "@/app/lib/auth";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const token = extractToken(req);
    if (!token) return NextResponse.json({ error: "未登录" }, { status: 401 });
    const payload = verifyToken(token);
    if (!payload || !payload.isAdmin) return NextResponse.json({ error: "无权限" }, { status: 403 });

    const { id: cardId } = await params;
    const { newPrice, reason } = await req.json();

    if (!newPrice || newPrice < 1 || !Number.isInteger(newPrice)) {
      return NextResponse.json({ error: "价格须为正整数" }, { status: 400 });
    }

    const card = await prisma.card.findUnique({ where: { id: cardId } });
    if (!card) return NextResponse.json({ error: "卡片不存在" }, { status: 404 });

    const oldPrice = card.currentPrice;

    await prisma.$transaction([
      prisma.card.update({
        where: { id: cardId },
        data: { currentPrice: newPrice, previousPrice: oldPrice },
      }),
      prisma.priceHistory.create({
        data: { cardId, oldPrice, newPrice, reason: reason || "" },
      }),
    ]);

    return NextResponse.json({ oldPrice, newPrice, reason });
  } catch {
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
