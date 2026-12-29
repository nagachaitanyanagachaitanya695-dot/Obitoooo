import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Block, { Answers, Wide } from "@/components/Block";
import Crumbs from "@/components/Crumbs";
import JsonLd from "@/components/JsonLd";
import OfferCard from "@/components/store/OfferCard";
import { offersIn } from "@/content/store";
import { products, site } from "@/content/site";
import { money } from "@/lib/cart-text";
import { abs, crumbList, listed, lowest, priceText, shopFaq } from "@/lib/seo";

const title = "Flipper Zero, ESP32 & RP2040 Gadgets in India";
const description = `Pocket tools for radio, security learning and electronics, priced in rupees: Flipper Zero, T-Embed CC1101, Cardputer, USB Rubber Ducky and RP2040 boards.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/shop", types: { "text/markdown": "/shop.md" } },
  openGraph: { title: `${title} · ${site.brand} Shop`, description, url: "/shop", siteName: site.brand, type: "website", images: [{ url: "/shop/share/shop.jpg", width: 1200, height: 630, alt: "KNC404 Shop" }] },
};

export default function ShopPage() {
  const prices = products.map(lowest);
  return (
    <main id="main" className="relative pb-10">
      <JsonLd
        graph={[
          crumbList([{ name: "Shop", path: "/shop" }]),
          { "@type": "ItemList", name: "KNC404 Shop", numberOfItems: listed.length, itemListElement: listed.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: abs(`/shop/${p.id}`) })) },
        ]}
      />
      <header className="px-5 pt-36 sm:px-10 sm:pt-44">
        <Crumbs items={[{ name: "Shop" }]} />
        <h1 className="reveal readable mt-8 font-display text-[clamp(3rem,9vw,8rem)] uppercase leading-[0.86]" style={{ animationDelay: "60ms" }}>
          Hacking &amp; <span className="block pb-[0.1em] font-serif normal-case italic text-gradient -ml-[0.1em] pl-[0.1em]">maker gadgets.</span>
        </h1>
        <p className="reveal readable mt-6 max-w-2xl text-lg leading-relaxed text-bone/95" style={{ animationDelay: "120ms" }}>
          KNC404 sells pocket hardware for radio, security learning and electronics projects in India: {products.length} products from {money(Math.min(...prices))} to {money(Math.max(...prices))}. You
          order on WhatsApp or Instagram, and availability and delivery time are confirmed there after you order.
        </p>
      </header>

      <h2 className="sr-only">All gadgets</h2>
      <ul className="mt-10 grid grid-cols-2 gap-3 px-5 sm:gap-4 sm:px-10 md:grid-cols-3 xl:grid-cols-4">
        {offersIn("gadgets").map((o, i) => (
          <li key={o.id} className="reveal" style={{ animationDelay: `${120 + (i % 4) * 60}ms` }}>
            <OfferCard o={o} eager={i < 4} small />
          </li>
        ))}
      </ul>

      <div className="mt-14">
        <Block n={1} title="Compare">
          <Wide label="All products compared">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <caption className="sr-only">All products with what they are and what they cost</caption>
              <thead>
                <tr className="font-mono text-[11px] uppercase tracking-[0.15em] text-bone/85">
                  <th scope="col" className="px-2 pb-3 font-normal">Product</th>
                  <th scope="col" className="px-2 pb-3 font-normal">Price</th>
                  <th scope="col" className="px-2 pb-3 font-normal">What it is</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bone/20 border-t border-bone/20">
                {[...products]
                  .sort((a, b) => lowest(a) - lowest(b))
                  .map((p) => (
                    <tr key={p.id}>
                      <th scope="row" className="px-2 py-3 align-top font-normal">
                        <Link href={`/shop/${p.id}`} className="underline decoration-blood underline-offset-4 hover:text-blood">
                          {p.name}
                        </Link>
                      </th>
                      <td className="whitespace-nowrap px-2 py-3 align-top font-mono">{priceText(p)}</td>
                      <td className="px-2 py-3 align-top text-bone/90">{p.short}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </Wide>
        </Block>
        <Block n={2} title="Which one is for you?">
          <Answers items={shopFaq} />
        </Block>
        <Block n={3} title="Use them well">
          <p className="leading-relaxed">
            These tools are for learning, research and testing you have permission for. Use them only on networks, devices and systems you own or have written permission to test. Brand and product names
            belong to their owners.
          </p>
        </Block>
      </div>
    </main>
  );
}
