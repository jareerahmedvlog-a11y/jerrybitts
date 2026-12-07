import type { Metadata } from "next";
import { ContactView } from "@/components/views/InfoViews";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact",
  description: "Call or WhatsApp Jerry Bites Express in Karachi, or find your nearest branch.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return <ContactView />;
}
