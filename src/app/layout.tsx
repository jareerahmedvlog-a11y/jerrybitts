import type { Metadata, Viewport } from "next";
import { Anton, Instrument_Serif, Manrope } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";

const anton = Anton({ variable: "--font-anton", weight: "400", subsets: ["latin"], display: "swap" });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], display: "swap" });
const instrument = Instrument_Serif({
  variable: "--font-instrument",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Jerry Bites Express - Giant Shapater Rolls, Burgers & Pizza in Karachi",
    template: "%s | Jerry Bites Express",
  },
  description:
    "Jerry Bites Express, Karachi. Giant Shapater poori paratha rolls, Zinger burgers, pizza deals and tikka. Watch your food built in 3D, then order online for delivery or takeaway.",
  applicationName: "Jerry Bites Express",
  openGraph: {
    type: "website",
    siteName: "Jerry Bites Express",
    locale: "en_PK",
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "Jerry Bites Express" }],
  },
  twitter: { card: "summary_large_image", images: ["/og-image.jpg"] },
  icons: {
    icon: [{ url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/brand/icon-180.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b0c0f",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const mode = (await cookies()).get("jb_mode")?.value === "3d" ? "3d" : "normal";
  return (
    <html
      lang="en"
      data-mode={mode}
      data-scroll-behavior="smooth"
      className={`${anton.variable} ${manrope.variable} ${instrument.variable} antialiased`}
      suppressHydrationWarning
    >
      <body>{children}</body>
    </html>
  );
}
