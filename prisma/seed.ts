import "dotenv/config";
import { PrismaClient } from "../app/generated/prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash("admin123", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@game.com" },
    update: {},
    create: {
      username: "admin",
      email: "admin@game.com",
      passwordHash: adminPassword,
      isAdmin: true,
      points: 999999,
    },
  });
  console.log(`Admin: ${admin.username} (${admin.email})`);

  const card = await prisma.card.upsert({
    where: { id: "wangsicong" },
    update: {},
    create: {
      id: "wangsicong",
      name: "王思聪卡",
      description: "王思聪公众影响力指数卡——根据其微博动态、热搜事件、商业动作等综合评估",
      currentPrice: 100,
      previousPrice: 100,
    },
  });
  console.log(`Card: ${card.name} (${card.id}) price=${card.currentPrice}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
