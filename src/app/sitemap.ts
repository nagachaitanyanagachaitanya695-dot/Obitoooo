import type { MetadataRoute } from "next";
import { caseStudies } from "@/content/studio";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://obito-dev.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    ...caseStudies.map((c) => ({ url: `${SITE_URL}/work/${c.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...["privacy", "terms", "refunds"].map((p) => ({ url: `${SITE_URL}/${p}`, lastModified: now, changeFrequency: "yearly" as const, priority: 0.3 })),
  ];
}
