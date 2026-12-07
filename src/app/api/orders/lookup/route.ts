import { db } from "@/lib/db";
import { clientIp, handle, HttpError, json, parseJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { orderLookupSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const publicSelect = {
  orderNumber: true,
  publicToken: true,
  status: true,
  branchName: true,
  fulfillment: true,
  total: true,
  createdAt: true,
} as const;

/** Customer order finder: order number OR the mobile used when ordering. */
export const POST = handle(async (request: Request) => {
  const ip = clientIp(request);
  const limit = rateLimit(`order-lookup:${ip}`, 20, 10 * 60_000);
  if (!limit.ok) {
    throw new HttpError(429, `Too many lookups. Please wait ${limit.retryAfter}s and try again, or call the branch.`);
  }

  const input = await parseJson(request, orderLookupSchema);

  if (input.orderNumber) {
    const order = await db.order.findUnique({
      where: { orderNumber: input.orderNumber },
      select: publicSelect,
    });
    if (!order) throw new HttpError(404, "We could not find that order number. Check it and try again.");
    return json({
      mode: "order",
      orders: [
        {
          orderNumber: order.orderNumber,
          token: order.publicToken,
          status: order.status,
          branchName: order.branchName,
          fulfillment: order.fulfillment,
          total: order.total,
          createdAt: order.createdAt,
        },
      ],
    });
  }

  const since = new Date(Date.now() - 60 * 24 * 60 * 60_000); // last 60 days
  const rows = await db.order.findMany({
    where: { phone: input.phone!, createdAt: { gte: since } },
    orderBy: { createdAt: "desc" },
    take: 12,
    select: publicSelect,
  });
  if (rows.length === 0) {
    throw new HttpError(404, "No recent orders found for that mobile number.");
  }

  return json({
    mode: "phone",
    orders: rows.map((o) => ({
      orderNumber: o.orderNumber,
      token: o.publicToken,
      status: o.status,
      branchName: o.branchName,
      fulfillment: o.fulfillment,
      total: o.total,
      createdAt: o.createdAt,
    })),
  });
});
