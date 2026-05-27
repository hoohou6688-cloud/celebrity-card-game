import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const card = await prisma.card.findUnique({
      where: { id },
      include: { priceHistory: { orderBy: { createdAt: "desc" } } },
    });
    if (!card) return NextResponse.json({ error: "卡片不存在" }, { status: 404 });
    return NextResponse.json(card);
  } catch {
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
