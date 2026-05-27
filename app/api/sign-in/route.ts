import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { verifyToken, extractToken } from "@/app/lib/auth";
import { SIGN_IN_POINTS } from "@/app/lib/constants";

export async function POST(req: NextRequest) {
  try {
    const token = extractToken(req);
    if (!token) return NextResponse.json({ error: "未登录" }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: "登录已过期" }, { status: 401 });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existing = await prisma.dailySignIn.findUnique({
      where: {
        userId_date: { userId: payload.userId, date: today },
      },
    });
    if (existing) {
      return NextResponse.json({ error: "今天已签到" }, { status: 400 });
    }

    const [signIn, user] = await prisma.$transaction([
      prisma.dailySignIn.create({
        data: { userId: payload.userId, date: today, points: SIGN_IN_POINTS },
      }),
      prisma.user.update({
        where: { id: payload.userId },
        data: { points: { increment: SIGN_IN_POINTS } },
      }),
    ]);

    return NextResponse.json({ points: signIn.points, balance: user.points });
  } catch {
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
