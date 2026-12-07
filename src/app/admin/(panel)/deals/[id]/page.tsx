import type { Metadata } from "next";
import { DealEditor } from "@/components/admin/Deals";

export const metadata: Metadata = { title: "Edit deal" };

export default async function EditDealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DealEditor key={id} id={id} />;
}
