import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Block, { Answers, Points, Wide } from "@/components/Block";
import Crumbs from "@/components/Crumbs";
import CtaBand from "@/components/CtaBand";
import GuideLinks from "@/components/GuideLinks";
import JsonLd from "@/components/JsonLd";
import { guidesFor } from "@/content/guides";
import { servicePages } from "@/content/services";
import { adServices, packages, site } from "@/content/site";
import { comparison, processSteps, studioServices } from "@/content/studio";
import { money } from "@/lib/cart-text";
import { abs, crumbList, STUDIO } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return servicePages.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/services/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const s = servicePages.find((x) => x.slug === slug);
  if (!s) return {};
  const path = `/services/${s.slug}`;
  return {
    title: s.title,
    description: s.description,
    alternates: { canonical: path, types: { "text/markdown": `${path}.md` } },
    openGraph: { title: `${s.title} · ${site.brand}`, description: s.description, url: path, siteName: site.brand, type: "website", images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: `${site.brand}: crafting the extraordinary` }] },
  };
}

const cell = "px-2 py-3 align-top";

export default async function ServicePage({ params }: PageProps<"/services/[slug]">) {
  const { slug } = await params;
  const s = servicePages.find((x) => x.slug === slug);
  if (!s) notFound();
  const from = studioServices.find((x) => x.id === s.id)?.from;
  let n = 0;

  return (
    <main id="main" className="relative">
      <JsonLd
        graph={[
          {
            "@type": "Service",
            "@id": `${abs(`/services/${s.slug}`)}#service`,
            name: s.h1,
            description: s.description,
            url: abs(`/services/${s.slug}`),
            provider: { "@id": STUDIO },
            areaServed: "Worldwide",
            ...(from ? { offers: { "@type": "Offer", priceCurrency: "INR", priceSpecification: { "@type": "PriceSpecification", minPrice: from, priceCurrency: "INR" } } } : {}),
          },
          crumbList([{ name: s.name, path: `/services/${s.slug}` }]),
        ]}
      />
      <header className="px-5 pb-6 pt-40 sm:px-10 sm:pt-48">
        <Crumbs items={[{ name: s.name }]} />
        <h1 className="reveal readable mt-8 max-w-5xl font-display text-[clamp(3.1rem,9.5vw,8.5rem)] uppercase leading-[0.86]" style={{ animationDelay: "60ms" }}>
          {s.h1}
        </h1>
        <p className="reveal readable mt-7 max-w-3xl text-lg leading-relaxed text-bone sm:text-xl" style={{ animationDelay: "120ms" }}>
          {s.answer}
        </p>
      </header>

      {s.parts.map((part) => (
        <Block key={part.h} n={++n} title={part.h}>
          {part.p?.map((t) => (
            <p key={t} className="text-lg leading-relaxed [&+p]:mt-4">
              {t}
            </p>
          ))}
          {part.list && <Points items={part.list} />}
        </Block>
      ))}

      {s.prices === "packages" && (
        <Block n={++n} title="Prices">
          <Wide label="Website packages compared">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <caption className="sr-only">Website packages compared</caption>
              <thead>
                <tr>
                  <th scope="col" className={cell}>
                    <span className="sr-only">What is included</span>
                  </th>
                  {packages.map((k) => (
                    <th key={k.id} scope="col" className={`${cell} font-normal`}>
                      <span className="block font-display text-2xl uppercase leading-none">{k.name}</span>
                      <span className="mt-2 block whitespace-nowrap font-mono text-xs text-bone/90">from {money(k.from)}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-bone/20 border-t border-bone/20">
                {comparison.map((r) => (
                  <tr key={r.row}>
                    <th scope="row" className={`${cell} font-mono text-[11px] font-normal uppercase tracking-[0.12em] text-bone/85`}>
                      {r.row}
                    </th>
                    {r.values.map((v, k) => (
                      <td key={packages[k].id} className={cell}>
                        {v === "✓" ? (
                          <>
                            <span aria-hidden className="text-blood">✓</span>
                            <span className="sr-only">Yes</span>
                          </>
                        ) : v === "—" ? (
                          <>
                            <span aria-hidden className="text-bone/70">—</span>
                            <span className="sr-only">No</span>
                          </>
                        ) : (
                          v
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Wide>
        </Block>
      )}
      {s.prices === "ads" && (
        <Block n={++n} title="Prices">
          <ul className="divide-y divide-bone/20">
            {adServices.map((a) => (
              <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4 first:pt-0 last:pb-0">
                <span className="font-serif text-2xl italic">{a.title}</span>
                <span className="font-mono text-sm">from {money(a.from)}</span>
                <span className="w-full text-sm text-bone/90">
                  {a.format}. {a.desc}
                </span>
              </li>
            ))}
          </ul>
        </Block>
      )}

      <Block n={++n} title="How it goes">
        <ol className="grid gap-5 sm:grid-cols-2">
          {processSteps.map((x) => (
            <li key={x.n}>
              <h3 className="font-display text-2xl uppercase leading-none">
                <span className="mr-3 font-mono text-xs text-blood">{x.n}</span>
                {x.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-bone/90">{x.text}</p>
            </li>
          ))}
        </ol>
      </Block>

      <Block n={++n} title="Proof">
        <p className="text-lg leading-relaxed">{s.proof.text}</p>
        <Link href={s.proof.href} className="mt-5 inline-block rounded-full border border-blood px-5 py-3 font-mono text-[11px] uppercase tracking-[0.15em] text-blood transition-colors hover:bg-blood hover:text-ink">
          {s.proof.label} →
        </Link>
      </Block>

      <Block n={++n} title="Questions">
        <Answers items={s.faq} />
      </Block>

      {guidesFor(`/services/${s.slug}`).length > 0 && (
        <Block n={++n} title="Good to read" plain>
          <GuideLinks items={guidesFor(`/services/${s.slug}`)} />
        </Block>
      )}

      <Block n={++n} title="Other services" plain>
        <ul className="flex flex-wrap gap-3">
          {servicePages
            .filter((x) => x.slug !== s.slug)
            .map((x) => (
              <li key={x.slug}>
                <Link href={`/services/${x.slug}`} className="glass block rounded-full px-6 py-3.5 font-mono text-xs uppercase tracking-[0.18em] transition-colors hover:text-blood">
                  {x.name} →
                </Link>
              </li>
            ))}
        </ul>
      </Block>

      <CtaBand kicker={s.name} title="Tell me what you need," accent="get a fixed price." />
    </main>
  );
}
