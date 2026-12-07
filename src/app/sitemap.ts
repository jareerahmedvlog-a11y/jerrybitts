import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/menu`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/deals`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/our-food`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${siteUrl}/branches`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ];
}
