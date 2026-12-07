import type { Metadata } from "next";
import { HomeView } from "@/components/views/ModeViews";
import { getSiteData } from "@/lib/menu";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Jerry Bites Express - Giant Shapater Rolls, Burgers & Pizza in Karachi" },
  alternates: { canonical: "/" },
};

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default async function HomePage() {
  const { menu, settings, branches } = await getSiteData();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Restaurant",
        "@id": `${siteUrl}/#restaurant`,
        name: settings.siteName,
        slogan: settings.tagline,
        url: siteUrl,
        image: `${siteUrl}/og-image.jpg`,
        logo: `${siteUrl}/brand/icon-512.png`,
        servesCuisine: ["Pakistani", "Fast Food", "Rolls", "Burgers", "Pizza", "BBQ"],
        priceRange: "Rs. 250 - Rs. 1,600",
        currenciesAccepted: "PKR",
        telephone: settings.contactPhone ?? undefined,
        acceptsReservations: false,
        hasMenu: `${siteUrl}/menu`,
        department: branches.map((b) => ({
          "@type": "Restaurant",
          name: `${settings.siteName} - ${b.name}`,
          telephone: b.phone ?? undefined,
          address: { "@type": "PostalAddress", streetAddress: b.address, addressLocality: b.city, addressCountry: "PK" },
        })),
      },
      {
        "@type": "Menu",
        "@id": `${siteUrl}/menu#menu`,
        name: `${settings.siteName} Menu`,
        inLanguage: "en",
        hasMenuSection: menu.categories.map((c) => ({
          "@type": "MenuSection",
          name: c.name,
          hasMenuItem: [
            ...menu.products
              .filter((p) => p.categoryId === c.id && p.sellable)
              .map((p) => {
                const price = p.promoPrice ?? p.price ?? (p.options.length ? Math.min(...p.options.map((o) => o.price)) : null);
                return {
                  "@type": "MenuItem",
                  name: p.name,
                  description: p.description ?? undefined,
                  ...(price != null ? { offers: { "@type": "Offer", price, priceCurrency: "PKR" } } : {}),
                };
              }),
            ...menu.deals
              .filter((d) => d.categoryId === c.id && d.type === "BUNDLE" && d.price != null)
              .map((d) => ({
                "@type": "MenuItem",
                name: d.title,
                description: d.description ?? undefined,
                offers: { "@type": "Offer", price: d.price, priceCurrency: "PKR" },
              })),
          ],
        })),
      },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <HomeView />
    </>
  );
}
