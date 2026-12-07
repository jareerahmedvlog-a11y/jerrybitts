import type { Metadata } from "next";
import { TrackOrderForm } from "@/components/order/TrackOrderForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Find Your Order",
  description: "Look up your Jerry Bites Express order with your order number or mobile number.",
  robots: { index: false, follow: false },
};

export default function TrackOrderPage() {
  return (
    <div className="pt-[var(--header-h)]">
      <TrackOrderForm />
    </div>
  );
}
