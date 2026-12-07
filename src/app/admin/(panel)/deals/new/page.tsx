import type { Metadata } from "next";
import { DealEditor } from "@/components/admin/Deals";

export const metadata: Metadata = { title: "New deal" };

export default function NewDealPage() {
  return <DealEditor />;
}
