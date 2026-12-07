import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, json } from "@/lib/http";
import { getDashboardStats, startOfBusinessDay } from "@/lib/orders";

export const dynamic = "force-dynamic";

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const since = new Date(startOfBusinessDay().getTime() - 6 * 24 * 60 * 60 * 1000);
  const [stats, recent, topItems, lastWeek] = await Promise.all([
    getDashboardStats(),
    db.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        total: true,
        status: true,
        branchName: true,
        fulfillment: true,
        createdAt: true,
        _count: { select: { items: true } },
      },
    }),
    db.orderItem.groupBy({
      by: ["name"],
      where: { order: { status: { not: "CANCELLED" } } },
      _sum: { quantity: true, lineTotal: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
    db.order.findMany({
      where: { createdAt: { gte: since }, status: { not: "CANCELLED" } },
      select: { createdAt: true, total: true },
    }),
  ]);

  const days: { date: string; orders: number; sales: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const start = new Date(startOfBusinessDay().getTime() - i * 86_400_000);
    const end = new Date(start.getTime() + 86_400_000);
    const inDay = lastWeek.filter((o) => o.createdAt >= start && o.createdAt < end);
    days.push({ date: start.toISOString(), orders: inDay.length, sales: inDay.reduce((s, o) => s + o.total, 0) });
  }

  return json({
    stats,
    recent,
    topItems: topItems.map((t) => ({ name: t.name, quantity: t._sum.quantity ?? 0, sales: t._sum.lineTotal ?? 0 })),
    days,
  });
});
