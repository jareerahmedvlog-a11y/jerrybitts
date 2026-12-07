import { db } from "@/lib/db";
import { handle, HttpError, json } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Customer-facing order status. Looked up by an unguessable token; no phone or address is returned. */
export const GET = handle(async (_request: Request, ctx: { params: Promise<{ token: string }> }) => {
  const { token } = await ctx.params;
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) throw new HttpError(404, "Order not found.");
  const order = await db.order.findUnique({
    where: { publicToken: token },
    select: {
      orderNumber: true,
      status: true,
      customerName: true,
      branchName: true,
      fulfillment: true,
      subtotal: true,
      deliveryFee: true,
      total: true,
      createdAt: true,
      updatedAt: true,
      items: {
        select: { name: true, optionName: true, quantity: true, freeQuantity: true, unitPrice: true, lineTotal: true, promoLabel: true, components: true },
      },
    },
  });
  if (!order) throw new HttpError(404, "Order not found.");
  return json({ order: { ...order, customerName: order.customerName.split(" ")[0] } });
});
