import type { Metadata } from "next";
import Hero from "@/components/sections/Hero";
import Manifesto from "@/components/sections/Manifesto";
import Work from "@/components/sections/Work";
import Projects from "@/components/sections/Projects";
import Services from "@/components/sections/Services";
import Shop from "@/components/sections/Shop";
import Ads from "@/components/sections/Ads";
import About from "@/components/sections/About";
import Process from "@/components/sections/Process";
import Pricing from "@/components/sections/Pricing";
import Booking from "@/components/sections/Booking";
import Faq from "@/components/sections/Faq";
import Terminal from "@/components/sections/Terminal";
import Contact from "@/components/sections/Contact";
import Band from "@/components/fx/Band";
import ScrollFX from "@/components/fx/ScrollFX";
import CtaBand from "@/components/CtaBand";
import { site } from "@/content/site";
import { faq, studioServices } from "@/content/studio";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://obito-dev.vercel.app";

/** Structured data: who Obito is, what's offered, and the FAQ. Facts only. */
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfessionalService",
      "@id": `${SITE_URL}/#studio`,
      name: site.name,
      url: SITE_URL,
      description: "Creative technology studio: cinematic 3D websites, e-commerce, branding and video ads.",
      image: `${SITE_URL}/opengraph-image.jpg`,
      areaServed: "Worldwide",
      priceRange: "₹₹",
      sameAs: [site.instagram],
      makesOffer: studioServices.map((s) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: s.title, description: s.text },
        ...(s.from ? { priceSpecification: { "@type": "PriceSpecification", minPrice: s.from, priceCurrency: "INR" } } : {}),
      })),
    },
    {
      "@type": "FAQPage",
      mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ],
};

/** Sections that get the 3D tilt-in scroll effect. */
const FX = ({ children }: { children: React.ReactNode }) => (
  <div data-fx className="overflow-x-clip">
    <div>{children}</div>
  </div>
);

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <main id="main">
        <Hero />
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
          <Booking />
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
