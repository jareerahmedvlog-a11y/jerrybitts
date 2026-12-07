import type { Metadata } from "next";
import { BranchesView } from "@/components/views/InfoViews";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Branches in Karachi",
  description: "Jerry Bites Express branches: Garden West (Shoe Market, Saddar), F.B. Area / Sharifabad, Gulshan-e-Iqbal Block 4 and Maskan. Addresses, phone numbers and directions.",
  alternates: { canonical: "/branches" },
};

export default function BranchesPage() {
  return <BranchesView />;
}
