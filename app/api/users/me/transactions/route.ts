import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { verifyToken, extractToken } from "@/app/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const token = extractToken(req);
    if (!token) return NextResponse.json({ error: "未登录" }, { status: 401 });
    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: "登录已过期" }, { status: 401 });

    const transactions = await prisma.transaction.findMany({
      where: { userId: payload.userId },
      orderBy: { createdAt: "desc" },
      include: { card: { select: { name: true } } },
      take: 50,
    });

    return NextResponse.json(transactions);
  } catch {
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
