import type { Metadata } from "next";
import Crumbs from "@/components/Crumbs";
import CtaBand from "@/components/CtaBand";
import GuideLinks from "@/components/GuideLinks";
import JsonLd from "@/components/JsonLd";
import { guides } from "@/content/guides";
import { site } from "@/content/site";
import { abs, crumbList } from "@/lib/seo";

const title = "Guides: Website & Ad Prices, Gadgets Compared";
const description = "Short, honest answers with prices in rupees: what websites and video ads cost in India, and which hacking and maker gadget fits you.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/guides", types: { "text/markdown": "/guides.md" } },
  openGraph: { title: `${title} · ${site.brand}`, description, url: "/guides", siteName: site.brand, type: "website", images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: site.brand }] },
};

export default function GuidesPage() {
  return (
    <main id="main" className="relative">
      <JsonLd graph={[crumbList([{ name: "Guides", path: "/guides" }]), { "@type": "ItemList", itemListElement: guides.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: g.h1, url: abs(`/guides/${g.slug}`) })) }]} />
      <header className="px-5 pb-8 pt-40 sm:px-10 sm:pt-48">
        <Crumbs items={[{ name: "Guides" }]} />
        <h1 className="reveal readable mt-8 font-display text-[clamp(3.1rem,9.5vw,8.5rem)] uppercase leading-[0.86]">Guides</h1>
        <p className="reveal readable mt-7 max-w-3xl text-lg leading-relaxed text-bone sm:text-xl">{description}</p>
      </header>
      <section className="px-5 pb-20 sm:px-10" aria-label="All guides">
        <GuideLinks items={guides} />
      </section>
      <CtaBand kicker="Questions" title="Didn't find it?" accent="just ask." />
    </main>
  );
}
