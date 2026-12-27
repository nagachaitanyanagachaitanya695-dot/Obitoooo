import type { MetadataRoute } from "next";
import { servicePages } from "@/content/services";
import { site } from "@/content/site";
import { caseStudies } from "@/content/studio";
import { abs, listed } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, images: string[] = []) => ({ url: abs(path), lastModified: site.updated, ...(images.length ? { images: images.map(abs) } : {}) });
  return [
    page("/", ["/opengraph-image.jpg"]),
    page("/store", ["/store/web-studio.webp"]),
    page("/shop"),
    ...listed.map((p) => page(`/shop/${p.id}`, [p.image])),
    ...servicePages.map((s) => page(`/services/${s.slug}`)),
    ...caseStudies.map((c) => page(`/work/${c.slug}`, [c.cover])),
    ...["/privacy", "/terms", "/refunds"].map((p) => page(p)),
  ];
}
