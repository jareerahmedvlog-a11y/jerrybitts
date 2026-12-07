import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderStatusView } from "@/components/order/OrderStatusView";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Received",
  robots: { index: false, follow: false },
};

export default async function OrderSuccessPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) notFound();
  const order = await db.order.findUnique({
    where: { publicToken: token },
    include: { items: true, branch: { select: { phone: true } } },
  });
  if (!order) notFound();
  return (
    <div className="pt-[var(--header-h)]">
      <OrderStatusView
        token={token}
        initial={{
          orderNumber: order.orderNumber,
          status: order.status,
          customerName: order.customerName.split(" ")[0],
          branchName: order.branchName,
          branchPhone: order.branch?.phone ?? null,
          fulfillment: order.fulfillment,
          subtotal: order.subtotal,
          deliveryFee: order.deliveryFee,
          total: order.total,
          createdAt: order.createdAt.toISOString(),
          items: order.items.map((i) => ({
            name: i.name,
            optionName: i.optionName,
            quantity: i.quantity,
            freeQuantity: i.freeQuantity,
            lineTotal: i.lineTotal,
            promoLabel: i.promoLabel,
          })),
        }}
      />
    </div>
  );
}
