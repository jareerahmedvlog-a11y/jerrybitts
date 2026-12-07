import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, json } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Lightweight endpoint polled by every admin page to surface incoming orders. */
export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const sinceParam = new URL(request.url).searchParams.get("since");
  const since = sinceParam && !Number.isNaN(Date.parse(sinceParam)) ? new Date(sinceParam) : null;
  const serverTime = new Date();
  const [newCount, latest] = await Promise.all([
    db.order.count({ where: { status: "NEW" } }),
    since
      ? db.order.findMany({
          where: { createdAt: { gt: since } },
          orderBy: { createdAt: "desc" },
          take: 10,
          select: { id: true, orderNumber: true, customerName: true, total: true, branchName: true, fulfillment: true, createdAt: true },
        })
      : Promise.resolve([]),
  ]);
  return json({ newCount, latest, serverTime: serverTime.toISOString() });
});
