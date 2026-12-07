import type { Metadata } from "next";
import { OurFoodView } from "@/components/views/ModeViews";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Food - 3D Food Experience",
  description: "Watch a Jerry Bites burger build itself and a giant Shapater roll go from dough to tawa in an interactive 3D experience.",
  alternates: { canonical: "/our-food" },
};

export default function OurFoodPage() {
  return <OurFoodView />;
}
