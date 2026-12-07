import type { Metadata } from "next";
import { DealsList } from "@/components/admin/Deals";

export const metadata: Metadata = { title: "Deals" };

export default function AdminDealsPage() {
  return <DealsList />;
}
