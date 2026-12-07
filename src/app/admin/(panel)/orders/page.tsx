import type { Metadata } from "next";
import { Suspense } from "react";
import { OrdersList } from "@/components/admin/OrdersList";

export const metadata: Metadata = { title: "Orders" };

export default function AdminOrdersPage() {
  return (
    <Suspense>
      <OrdersList />
    </Suspense>
  );
}
