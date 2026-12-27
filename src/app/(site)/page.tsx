import type { Metadata } from "next";
import Hero from "@/components/sections/Hero";
import Shelf from "@/components/store/Shelf";
import Manifesto from "@/components/sections/Manifesto";
import Work from "@/components/sections/Work";
import Projects from "@/components/sections/Projects";
import Services from "@/components/sections/Services";
import About from "@/components/sections/About";
import Process from "@/components/sections/Process";
import Contact from "@/components/sections/Contact";
import { Ads, Booking, Faq, Pricing, Shop, Terminal } from "@/components/sections/later";
import Band from "@/components/fx/Band";
import ScrollFX from "@/components/fx/ScrollFX";
import CtaBand from "@/components/CtaBand";
import { site } from "@/content/site";
import { faq, studioServices } from "@/content/studio";
import { servicePages } from "@/content/services";
import JsonLd from "@/components/JsonLd";
import { inquiryMode } from "@/lib/server/inbox";
import { abs, STUDIO } from "@/lib/seo";

export const metadata: Metadata = {
  alternates: { canonical: "/", types: { "text/markdown": "/index.md" } },
};

/** Who KNC404 is, what it offers, and the FAQ. Facts only, and all of them are on the page. */
const graph = [
  {
    "@type": "WebSite",
    "@id": `${site.url}/#website`,
    url: site.url,
    name: site.brand,
    alternateName: [site.name, site.domain],
    inLanguage: "en",
    publisher: { "@id": STUDIO },
  },
  {
    "@type": ["Organization", "OnlineStore"],
    "@id": STUDIO,
    name: site.brand,
    alternateName: site.name,
    url: site.url,
    logo: `${site.url}/apple-icon.png`,
    image: `${site.url}/opengraph-image.jpg`,
    description: "One-person creative technology studio from India: 3D websites, online stores, branding and video ads, plus a shop for hacking and maker gadgets.",
    address: { "@type": "PostalAddress", addressCountry: "IN" },
    areaServed: "Worldwide",
    knowsAbout: ["3D website design", "WebGL", "E-commerce websites", "Branding", "Video ads", "Flipper Zero", "ESP32", "RP2040"],
    sameAs: [site.instagram],
    makesOffer: studioServices.map((x) => {
      const page = servicePages.find((p) => p.id === x.id);
      return {
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: x.title, description: x.text, ...(page ? { url: abs(`/services/${page.slug}`) } : {}) },
        ...(x.from ? { priceSpecification: { "@type": "PriceSpecification", minPrice: x.from, priceCurrency: "INR" } } : {}),
      };
    }),
  },
  {
    "@type": "FAQPage",
    "@id": `${site.url}/#faq`,
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  },
];

/** Sections that get the 3D tilt-in scroll effect. */
const FX = ({ children }: { children: React.ReactNode }) => (
  <div data-fx className="overflow-x-clip">
    <div>{children}</div>
  </div>
);

export default function Home() {
  return (
    <>
      <JsonLd graph={graph} />
      <main id="main">
        <Hero />
        <Shelf />
        <Manifesto />
        <Work />
        <Projects />
        <Band />
        <FX>
          <Services />
        </FX>
        <FX>
          <Shop />
        </FX>
        <FX>
          <Ads />
        </FX>
        <Band reverse />
        <About />
        <Process />
        <FX>
          <Pricing />
        </FX>
        <FX>
          <Booking mode={inquiryMode()} />
        </FX>
        <Faq />
        <CtaBand />
        <FX>
          <Terminal />
        </FX>
        <Contact />
      </main>
      <ScrollFX />
    </>
  );
}
