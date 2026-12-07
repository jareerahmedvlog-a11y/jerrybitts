import type { Metadata } from "next";
import { MenuView } from "@/components/views/ModeViews";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Menu & Prices",
  description:
    "Jerry Bites Express menu with prices in PKR: Giant Shapater rolls, chicken rolls, Zinger burger, small, regular and large pizza, tikka with chapati and current deals.",
  alternates: { canonical: "/menu" },
};

export default function MenuPage() {
  return <MenuView />;
}
