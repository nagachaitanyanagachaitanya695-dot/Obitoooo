import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Block, { Answers, Points } from "@/components/Block";
import BuyBox from "@/components/BuyBox";
import Crumbs from "@/components/Crumbs";
import GuideLinks from "@/components/GuideLinks";
import JsonLd from "@/components/JsonLd";
import ProductBox from "@/components/ProductBox";
import { guidesFor } from "@/content/guides";
import { products, site } from "@/content/site";
import { money } from "@/lib/cart-text";
import { crumbList, lowest, priceText, productBlurb, productData, productFaq } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return products.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/shop/[id]">): Promise<Metadata> {
  const { id } = await params;
  const p = products.find((x) => x.id === id);
  if (!p) return {};
  const title = `${p.name} price in India: ${priceText(p)}`;
  const description = productBlurb(p);
  const path = `/shop/${p.id}`;
  return {
    title,
    description,
    ...(p.unlisted ? { robots: { index: false, follow: true }, alternates: { canonical: path } } : { alternates: { canonical: path, types: { "text/markdown": `${path}.md` } } }),
    openGraph: { title: `${p.name} · ${priceText(p)}`, description, url: path, siteName: site.brand, images: [{ url: `/shop/share/${p.id}.jpg`, width: 1200, height: 630, alt: p.name }], type: "website" },
    twitter: { card: "summary_large_image", title: `${p.name} · ${priceText(p)}`, description, images: [`/shop/share/${p.id}.jpg`] },
  };
}

export default async function ProductPage({ params }: PageProps<"/shop/[id]">) {
  const { id } = await params;
  const i = products.findIndex((x) => x.id === id);
  if (i === -1) notFound();
  const p = products[i];
  const more = [1, 2, 3].map((k) => products[(i + k) % products.length]);
  let n = 0;

  return (
    <main id="main" className="relative pb-10">
      <JsonLd graph={[productData(p), crumbList([{ name: "Shop", path: "/shop" }, { name: p.name, path: `/shop/${p.id}` }])]} />
      <header className="px-5 pt-40 sm:px-10 sm:pt-48">
        <Crumbs items={[{ name: "Shop", path: "/shop" }, { name: p.name }]} />
        <div className="mt-8 grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-14">
          <div
            className="reveal relative aspect-square max-h-[72svh] w-full overflow-hidden rounded-[2rem] border border-bone/20"
            style={{ background: `radial-gradient(70% 70% at 50% 45%, hsl(${p.hue} 90% 14% / 0.92), rgb(1 0 1 / 0.9) 78%)`, animationDelay: "60ms" }}
          >
            <ProductBox p={p} size={216} />
            {p.badge && <span className="absolute left-5 top-5 rounded-full bg-bone px-3 py-1 font-mono text-[11px] uppercase tracking-[0.15em] text-ink">{p.badge}</span>}
          </div>
          <div className="reveal" style={{ animationDelay: "120ms" }}>
            <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-blood">{p.kind}</div>
            <h1 className="readable mt-4 font-display text-[clamp(2.9rem,7vw,6.2rem)] uppercase leading-[0.88]">{p.name}</h1>
            <p className="readable mt-5 max-w-xl text-lg leading-relaxed text-bone/95">
              {p.name} is {p.short}
              {p.brand ? `, made by ${p.brand}` : ""}. {p.variants ? `Prices start at ${money(lowest(p))}` : `It costs ${money(p.price)}`} at KNC404 in India.
            </p>
            <div className="mt-7">
              <BuyBox p={p} />
            </div>
            {p.ships && <p className="readable mt-5 leading-relaxed text-ember">{p.ships}</p>}
            <p className="readable mt-4 text-sm leading-relaxed text-bone/90">
              {p.options ?? "Availability and delivery time are confirmed on WhatsApp after you order."}{" "}
              <Link href="/refunds" className="underline decoration-blood underline-offset-4 hover:text-bone">
                Refund &amp; cancellation rules
              </Link>
            </p>
          </div>
        </div>
      </header>

      <div className="mt-12">
        {p.desc && (
          <Block n={++n} title="What it is">
            <p className="text-lg leading-relaxed">{p.desc}</p>
          </Block>
        )}
        {p.features && (
          <Block n={++n} title="What it can do">
            <Points items={p.features} />
          </Block>
        )}
        {p.specs && (
          <Block n={++n} title="Specs">
            <table className="w-full text-left">
              <caption className="sr-only">{p.name} specifications</caption>
              <tbody className="divide-y divide-bone/20">
                {p.brand && (
                  <tr>
                    <th scope="row" className="w-2/5 py-3 pr-4 align-top font-mono text-[11px] font-normal uppercase tracking-[0.15em] text-bone/85">
                      Brand
                    </th>
                    <td className="py-3">{p.brand}</td>
                  </tr>
                )}
                {p.specs.map(([k, v]) => (
                  <tr key={k}>
                    <th scope="row" className="w-2/5 py-3 pr-4 align-top font-mono text-[11px] font-normal uppercase tracking-[0.15em] text-bone/85">
                      {k}
                    </th>
                    <td className="py-3">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Block>
        )}
        {p.inBox && (
          <Block n={++n} title="In the box">
            <Points items={p.inBox} />
          </Block>
        )}
        <Block n={++n} title="Questions">
          <Answers items={productFaq(p)} />
          {p.note && <p className="mt-8 border-t border-bone/20 pt-6 text-sm leading-relaxed text-bone/85">{p.note}</p>}
        </Block>
        {guidesFor(`/shop/${id}`).length > 0 && (
          <Block n={++n} title="Good to read" plain>
            <GuideLinks items={guidesFor(`/shop/${id}`)} />
          </Block>
        )}
        <Block n={++n} title="More from the shop" plain>
          <ul className="grid gap-4 sm:grid-cols-3">
            {more.map((m) => (
              <li key={m.id}>
                <Link href={`/shop/${m.id}`} className="glass group block overflow-hidden rounded-3xl transition-transform duration-500 hover:-translate-y-1.5">
                  <span className="relative block aspect-[5/6] overflow-hidden bg-white">
                    <Image src={m.image} alt={m.name} fill sizes="(min-width: 640px) 25vw, 90vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                  </span>
                  <span className="block p-5">
                    <span className="block font-serif text-2xl italic leading-tight group-hover:text-blood">{m.name}</span>
                    <span className="mt-2 block font-mono text-xs text-bone/90">{priceText(m)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/shop" className="mt-6 inline-block rounded-full border border-bone/40 px-6 py-3 font-mono text-xs uppercase tracking-[0.18em] transition-colors hover:border-bone">
            All products →
          </Link>
        </Block>
      </div>
    </main>
  );
}
