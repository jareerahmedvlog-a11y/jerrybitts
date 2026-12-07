import type { Metadata } from "next";
import { BranchesManager } from "@/components/admin/BranchesManager";

export const metadata: Metadata = { title: "Branches" };

export default function AdminBranchesPage() {
  return <BranchesManager />;
}
