import type { Metadata } from "next";
import { DealsView } from "@/components/views/ModeViews";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Special Deals",
  description: "Current Jerry Bites Express deals: Shapater roll bundles, squad deals, chicken roll offers and Buy One Get One Free pizza.",
  alternates: { canonical: "/deals" },
};

export default function DealsPage() {
  return <DealsView />;
}
