import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { caseStudies } from "@/content/studio";
import CtaBand from "@/components/CtaBand";
import JsonLd from "@/components/JsonLd";
import { abs, crumbList, STUDIO } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return caseStudies.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = caseStudies.find((c) => c.slug === slug);
  if (!p) return {};
  return {
    title: `${p.title}: ${p.category.toLowerCase()} case study`,
    description: p.summary,
    alternates: { canonical: `/work/${p.slug}`, types: { "text/markdown": `/work/${p.slug}.md` } },
    openGraph: { title: `${p.title}: a KNC404 case study`, description: p.summary, images: [{ url: p.cover }], type: "article" },
  };
}

export default async function CaseStudyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const i = caseStudies.findIndex((c) => c.slug === slug);
  if (i === -1) notFound();
  const p = caseStudies[i];
  const next = caseStudies[(i + 1) % caseStudies.length];

  return (
    <main id="main" className="relative">
      <JsonLd
        graph={[
          { "@type": "CreativeWork", "@id": `${abs(`/work/${p.slug}`)}#work`, name: p.title, description: p.summary, url: abs(`/work/${p.slug}`), image: abs(p.cover), dateCreated: p.year, genre: p.category, creator: { "@id": STUDIO } },
          crumbList([{ name: p.title, path: `/work/${p.slug}` }]),
        ]}
      />
      {/* Header */}
      <header className="px-5 pb-12 pt-44 sm:px-10 sm:pt-52">
        <Link
          href="/#projects"
          className="reveal inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-bone/85 transition-colors hover:text-bone"
        >
          ← All projects
        </Link>
        <div className="reveal mt-10 flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.25em]" style={{ animationDelay: "80ms" }}>
          <span className="text-blood">Case study</span>
          <span className="h-px w-8 bg-bone/25" />
          <span className="text-bone/90">{p.category}</span>
          <span className="text-bone/75">· {p.year}</span>
        </div>
        <h1 className="reveal mt-6 font-display text-[clamp(3.6rem,11vw,11rem)] uppercase leading-[0.85]" style={{ animationDelay: "140ms" }}>
          {p.title}
        </h1>
        <p className="reveal readable mt-6 max-w-2xl text-lg leading-relaxed text-bone/95" style={{ animationDelay: "200ms" }}>
          {p.summary}
        </p>
      </header>

      {/* Cover */}
      <div className="reveal px-5 sm:px-10" style={{ animationDelay: "260ms" }}>
        <div className={`relative overflow-hidden rounded-[2rem] border border-bone/20 bg-ink ${p.coverTall ? "aspect-[16/9]" : "aspect-[16/10]"}`}>
          {p.video ? (
            <video
              className="absolute inset-0 h-full w-full object-contain"
              src={p.video.src}
              poster={p.video.poster}
              controls
              playsInline
              preload="metadata"
              aria-label={`${p.title} video`}
            />
          ) : (
            <Image src={p.cover} alt={`${p.title} cover`} fill priority sizes="100vw" className="object-cover" />
          )}
        </div>
      </div>

      {/* Meta */}
      <section className="grid gap-8 px-5 py-16 sm:grid-cols-2 sm:px-10 lg:grid-cols-4" aria-label="Project details">
        {[
          { k: "Category", v: p.category },
          { k: "Year", v: p.year },
          { k: "Role", v: p.role },
        ].map((m) => (
          <div key={m.k} className="border-t border-bone/30 pt-4">
            <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-ash">{m.k}</div>
            <div className="mt-2 text-bone">{m.v}</div>
          </div>
        ))}
        <div className="border-t border-bone/30 pt-4">
          <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-ash">Live</div>
          {p.live ? (
            <a
              href={p.live.href}
              {...(p.live.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="mt-2 inline-block text-blood underline-offset-4 hover:underline"
            >
              {p.live.label} ↗
            </a>
          ) : (
            <div className="mt-2 text-bone/85">Shown on this site</div>
          )}
        </div>
      </section>

      {/* Objective */}
      <section className="grid gap-8 px-5 py-12 sm:px-10 lg:grid-cols-[0.35fr_1fr]" aria-labelledby="objective">
        <h2 id="objective" className="font-mono text-[11px] uppercase tracking-[0.3em] text-blood">
          01 — Objective
        </h2>
        <p className="readable font-serif text-[clamp(1.8rem,3.4vw,3rem)] italic leading-[1.15] text-bone/90">{p.objective}</p>
      </section>

      {/* Process */}
      <section className="grid gap-8 px-5 py-12 sm:px-10 lg:grid-cols-[0.35fr_1fr]" aria-labelledby="process">
        <h2 id="process" className="font-mono text-[11px] uppercase tracking-[0.3em] text-blood">
          02 — Process
        </h2>
        <ol className="glass rounded-3xl px-5 sm:px-8">
          {p.process.map((s, k) => (
            <li key={s.step} className="grid gap-2 border-t border-bone/20 py-6 first:border-0 sm:grid-cols-[4rem_12rem_1fr] sm:gap-6">
              <span className="font-mono text-xs text-bone/75">{String(k + 1).padStart(2, "0")}</span>
              <span className="font-display text-2xl uppercase leading-none">{s.step}</span>
              <span className="text-bone/90">{s.text}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Features + tech */}
      <section className="grid gap-8 px-5 py-12 sm:px-10 lg:grid-cols-[0.35fr_1fr]" aria-labelledby="features">
        <h2 id="features" className="font-mono text-[11px] uppercase tracking-[0.3em] text-blood">
          03 — Features
        </h2>
        <div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {p.features.map((f) => (
              <li key={f} className="glass rounded-2xl p-5 text-bone/95">
                <span className="mr-2 text-blood">✦</span>
                {f}
              </li>
            ))}
          </ul>
          <div className="mt-8 font-mono text-[11px] uppercase tracking-[0.25em] text-ash">Technologies</div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {p.tech.map((t) => (
              <li key={t} className="rounded-full border border-bone/30 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-bone/90">
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Results */}
      <section className="grid gap-8 px-5 py-12 sm:px-10 lg:grid-cols-[0.35fr_1fr]" aria-labelledby="results">
        <h2 id="results" className="font-mono text-[11px] uppercase tracking-[0.3em] text-blood">
          04 — What shipped
        </h2>
        <div>
          <ul className="readable space-y-3">
            {p.results.map((r) => (
              <li key={r} className="flex gap-3 text-lg text-bone/95">
                <span className="mt-1 text-blood">✓</span>
                {r}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-bone/80">Only verifiable facts are listed here. No invented metrics.</p>
        </div>
      </section>

      {/* Gallery */}
      <section className="px-5 py-12 sm:px-10" aria-label="Gallery">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.3em] text-blood">05 — Gallery</h2>
        {(() => {
          const wide = p.gallery.filter((g) => !g.tall);
          const tall = p.gallery.filter((g) => g.tall);
          const Fig = ({ g, wideImg }: { g: (typeof p.gallery)[number]; wideImg: boolean }) => (
            <figure className={`group relative overflow-hidden rounded-2xl border border-bone/20 bg-ink ${wideImg ? "aspect-[16/10]" : "aspect-[9/16]"}`}>
              <Image
                src={g.src}
                alt={g.alt}
                fill
                sizes={wideImg ? "(min-width: 640px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
                className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-[1.04]"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/90 to-transparent p-4 text-xs text-bone/95 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                {g.alt}
              </figcaption>
            </figure>
          );
          return (
            <div className="mt-8 space-y-4">
              {wide.length > 0 && (
                <div className={`grid gap-4 ${wide.length > 1 ? "sm:grid-cols-2" : ""}`}>
                  {wide.map((g) => (
                    <Fig key={g.src + g.alt} g={g} wideImg />
                  ))}
                </div>
              )}
              {tall.length > 0 && (
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  {tall.map((g) => (
                    <Fig key={g.src + g.alt} g={g} wideImg={false} />
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </section>

      {/* Next project */}
      <section className="px-5 py-16 sm:px-10" aria-label="Next project">
        <Link href={`/work/${next.slug}`} className="group block border-y border-bone/20 py-10">
          <div className="font-mono text-[11px] uppercase tracking-[0.3em] text-ash">Next project · {next.category}</div>
          <div className="mt-3 flex items-center justify-between gap-6">
            <span className="font-display text-[clamp(2.6rem,8vw,7rem)] uppercase leading-[0.9] transition-colors group-hover:text-blood">{next.title}</span>
            <span className="font-display text-5xl transition-transform duration-500 group-hover:translate-x-3">→</span>
          </div>
        </Link>
      </section>

      <CtaBand kicker="Want something like this?" title="Your project" accent="could be next." />
    </main>
  );
}
