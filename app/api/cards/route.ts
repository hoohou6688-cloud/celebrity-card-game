import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function GET(_req: NextRequest) {
  try {
    const cards = await prisma.card.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      include: {
        priceHistory: { orderBy: { createdAt: "desc" }, take: 5 },
      },
    });
    return NextResponse.json(cards);
  } catch {
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
