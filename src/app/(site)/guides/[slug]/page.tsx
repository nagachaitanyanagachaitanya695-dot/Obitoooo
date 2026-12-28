import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Block, { Answers, Points, Wide } from "@/components/Block";
import Crumbs from "@/components/Crumbs";
import CtaBand from "@/components/CtaBand";
import GuideLinks from "@/components/GuideLinks";
import JsonLd from "@/components/JsonLd";
import { guides } from "@/content/guides";
import { site } from "@/content/site";
import { abs, crumbList, STUDIO } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const g = guides.find((x) => x.slug === slug);
  if (!g) return {};
  const path = `/guides/${g.slug}`;
  return {
    title: g.title,
    description: g.description,
    alternates: { canonical: path, types: { "text/markdown": `${path}.md` } },
    openGraph: { title: `${g.title} · ${site.brand}`, description: g.description, url: path, siteName: site.brand, type: "article", publishedTime: g.date, images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: site.brand }] },
  };
}

export default async function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  const { slug } = await params;
  const g = guides.find((x) => x.slug === slug);
  if (!g) notFound();
  const path = `/guides/${g.slug}`;
  let n = 0;
  return (
    <main id="main" className="relative">
      <JsonLd
        graph={[
          {
            "@type": "Article",
            "@id": `${abs(path)}#article`,
            headline: g.h1,
            description: g.description,
            datePublished: g.date,
            dateModified: g.date,
            image: abs("/opengraph-image.jpg"),
            mainEntityOfPage: abs(path),
            author: { "@type": "Organization", "@id": STUDIO, name: site.brand, url: site.url },
            publisher: { "@type": "Organization", "@id": STUDIO, name: site.brand, url: site.url },
          },
          crumbList([{ name: "Guides", path: "/guides" }, { name: g.name, path }]),
        ]}
      />
      <header className="px-5 pb-6 pt-40 sm:px-10 sm:pt-48">
        <Crumbs items={[{ name: "Guides", path: "/guides" }, { name: g.name }]} />
        <h1 className="reveal readable mt-8 max-w-5xl font-display text-[clamp(2.7rem,8vw,7rem)] uppercase leading-[0.9]" style={{ animationDelay: "60ms" }}>
          {g.h1}
        </h1>
        <p className="reveal readable mt-7 max-w-3xl text-lg leading-relaxed text-bone sm:text-xl" style={{ animationDelay: "120ms" }}>
          {g.answer}
        </p>
        <p className="readable mt-4 font-mono text-xs text-bone/85">
          By {site.brand} · <time dateTime={g.date}>{new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(g.date))}</time>
        </p>
      </header>

      {g.parts.map((part) => (
        <Block key={part.h} n={++n} title={part.h}>
          {part.table && (
            <Wide label={part.table.label}>
              <table className="w-full min-w-[34rem] text-left text-sm">
                <caption className="sr-only">{part.table.label}</caption>
                <thead>
                  <tr>
                    {part.table.head.map((h) => (
                      <th key={h} scope="col" className="px-2 py-3 align-bottom font-mono text-[11px] font-normal uppercase tracking-[0.12em] text-ember">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-bone/20 border-t border-bone/20">
                  {part.table.rows.map(([first, ...rest]) => (
                    <tr key={first}>
                      <th scope="row" className="px-2 py-3 align-top font-medium text-bone">
                        {first}
                      </th>
                      {rest.map((v, i) => (
                        <td key={i} className="px-2 py-3 align-top text-bone/95">
                          {v}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </Wide>
          )}
          {part.p?.map((t) => (
            <p key={t} className={`leading-relaxed [&+p]:mt-4 ${part.table ? "mt-5 text-bone/90" : "text-lg"}`}>
              {t}
            </p>
          ))}
          {part.list && <Points items={part.list} />}
        </Block>
      ))}

      <Block n={++n} title="Questions">
        <Answers items={g.faq} />
      </Block>
      <Block n={++n} title="Next step" plain>
        <ul className="flex flex-wrap gap-3">
          {g.next.map((x) => (
            <li key={x.href}>
              <Link href={x.href} className="glass block rounded-full px-6 py-3.5 font-mono text-xs uppercase tracking-[0.18em] transition-colors hover:text-blood">
                {x.label} →
              </Link>
            </li>
          ))}
        </ul>
      </Block>
      <Block n={++n} title="More guides" plain>
        <GuideLinks items={guides.filter((x) => x.slug !== g.slug).slice(0, 4)} />
      </Block>
      <CtaBand kicker={g.name} title="Tell me what you need," accent="get a fixed price." />
    </main>
  );
}
