import type { Metadata } from "next";
import { OrderFlow } from "@/components/order/OrderFlow";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Complete Your Order",
  robots: { index: false, follow: false },
};

export default function OrderPage() {
  return (
    <div className="pt-[var(--header-h)]">
      <OrderFlow />
    </div>
  );
}
