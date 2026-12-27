import type { Metadata } from "next";
import Block, { Answers } from "@/components/Block";
import Crumbs from "@/components/Crumbs";
import JsonLd from "@/components/JsonLd";
import Deals from "@/components/store/Deals";
import OfferCard from "@/components/store/OfferCard";
import { buySteps, categories, offersIn, startsAt } from "@/content/store";
import { site } from "@/content/site";
import { money } from "@/lib/cart-text";
import { abs, crumbList, STUDIO, storeFaq } from "@/lib/seo";

const title = "Buy Websites, Video Ads, Combos & Gadgets in India";
const description = `One cart for everything: websites from ${money(startsAt("websites"))}, video ads from ${money(startsAt("ads"))}, combos from ${money(startsAt("combos"))} and gadgets from ${money(startsAt("gadgets"))}. Order on WhatsApp.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/store", types: { "text/markdown": "/store.md" } },
  openGraph: { title: `${title} · ${site.brand}`, description, url: "/store", siteName: site.brand, type: "website", images: [{ url: "/shop/share/store.jpg", width: 1200, height: 630, alt: `${site.brand} store` }] },
};

export default function StorePage() {
  return (
    <main id="main" className="relative pb-24">
      <JsonLd
        graph={[
          crumbList([{ name: "Store", path: "/store" }]),
          {
            "@type": "OfferCatalog",
            name: `${site.brand} store`,
            url: abs("/store"),
            provider: { "@id": STUDIO },
            itemListElement: (["websites", "ads", "combos"] as const).flatMap((cat) =>
              offersIn(cat).map((o) => ({ "@type": "Offer", name: o.name, description: o.line, url: abs(o.cat === "combos" ? "/store" : o.href), priceSpecification: { "@type": "PriceSpecification", minPrice: o.price, priceCurrency: "INR" } })),
            ),
          },
        ]}
      />
      <header className="px-5 pt-40 sm:px-10 sm:pt-48">
        <Crumbs items={[{ name: "Store" }]} />
        <h1 className="reveal readable mt-6 leading-[0.88]" style={{ animationDelay: "60ms" }}>
          <span className="block font-display text-[clamp(3.3rem,9vw,8rem)] uppercase">Buy anything,</span>
          <span className="block pb-[0.12em] font-serif text-[clamp(3.3rem,9vw,8rem)] italic text-gradient">one cart.</span>
        </h1>
        <Deals as="h2" className="reveal -mx-5 mt-7 sm:-mx-10" />
        <ol className="reveal glass mt-5 grid max-w-4xl gap-x-8 gap-y-3 rounded-3xl p-5 text-sm sm:grid-cols-3" style={{ animationDelay: "120ms" }}>
          {buySteps.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="w-3.5 shrink-0 font-display text-2xl leading-none text-ember">{i + 1}</span>
              <span className="leading-snug text-bone/95">
                <b className="font-medium text-bone">{s.title}.</b> {s.text}
              </span>
            </li>
          ))}
        </ol>
      </header>

      {categories.map((c) => (
        <section key={c.id} id={c.id} className="scroll-mt-32 px-5 pt-16 sm:px-10" aria-labelledby={`${c.id}-title`}>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-b-2 pb-4" style={{ borderColor: c.colour }}>
            <h2 id={`${c.id}-title`} className="readable font-display text-[clamp(2.6rem,5vw,4.4rem)] uppercase leading-[0.9]" style={{ color: c.colour }}>
              {c.label}
            </h2>
            <p className="readable text-bone/95">
              {c.line}. From {money(startsAt(c.id))}.
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {offersIn(c.id).map((o, i) => (
              <li key={o.id}>
                <OfferCard o={o} eager={c.id === "websites" && i < 2} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <div className="mt-14">
        <Block n={1} title="Good to know">
          <Answers items={storeFaq} />
        </Block>
      </div>
    </main>
  );
}
