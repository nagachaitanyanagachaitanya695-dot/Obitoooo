"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap } from "@/lib/gsap";
import { caseStudies, categories, placeholders, type CaseStudy, type Category } from "@/content/studio";
import { linkHandler, useGo } from "@/lib/nav";
import Chapter from "./Chapter";

type Filter = "All" | Category;

function ProjectCard({ p, big }: { p: CaseStudy; big?: boolean }) {
  return (
    <Link
      href={`/work/${p.slug}`}
      data-cursor="VIEW"
      className="pj-card group relative block overflow-hidden rounded-3xl border border-bone/20 bg-ink/70 transition-colors duration-500 hover:border-blood/60 focus-visible:border-blood"
    >
      <div className={`relative overflow-hidden ${big ? "aspect-[16/9]" : "aspect-[16/10]"}`}>
        {p.coverTall ? (
          <>
            <Image src={p.cover} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="scale-110 object-cover opacity-40 blur-2xl" aria-hidden />
            <Image
              src={p.cover}
              alt={`${p.title} preview`}
              fill
              sizes="(min-width: 1024px) 30vw, 60vw"
              className="object-contain p-4 transition-transform duration-[1.2s] ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-[1.04]"
            />
          </>
        ) : (
          <Image
            src={p.cover}
            alt={`${p.title} preview`}
            fill
            sizes={big ? "100vw" : "(min-width: 1024px) 50vw, 100vw"}
            priority={big}
            className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-[1.05]"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent" />
        <div className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-blood/25 to-transparent transition-transform duration-[1.1s] ease-out group-hover:translate-x-full" />
        <div className="absolute left-4 top-4 flex gap-2 font-mono text-[11px] uppercase tracking-[0.2em]">
          <span className="rounded-full bg-ink/70 px-3 py-1 text-blood backdrop-blur">{p.category}</span>
          <span className="rounded-full bg-ink/70 px-3 py-1 text-bone/90 backdrop-blur">{p.year}</span>
        </div>
      </div>
      <div className="relative -mt-14 p-6 sm:p-8">
        <h3 className={`font-display uppercase leading-[0.9] ${big ? "text-[clamp(2.6rem,6vw,5.5rem)]" : "text-[clamp(2.2rem,4vw,3.4rem)]"}`}>{p.title}</h3>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-bone/90 sm:text-base">{p.summary}</p>
        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Technologies">
          {p.tech.slice(0, big ? 7 : 4).map((t) => (
            <li key={t} className="rounded-full border border-bone/30 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.15em] text-bone/85">
              {t}
            </li>
          ))}
        </ul>
        <div className="mt-6 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-bone transition-colors group-hover:text-blood">
          View case study <span className="transition-transform duration-500 group-hover:translate-x-1.5">→</span>
        </div>
      </div>
    </Link>
  );
}

function PlaceholderCard({ title, text, category }: { title: string; text: string; category: Category }) {
  const go = useGo();
  return (
    <div className="pj-card relative flex flex-col justify-between overflow-hidden rounded-3xl border border-dashed border-bone/35 bg-ink/50 p-6 sm:p-8">
      <div className="flex gap-2 font-mono text-[11px] uppercase tracking-[0.2em]">
        <span className="rounded-full border border-bone/35 px-3 py-1 text-bone/85">{category}</span>
        <span className="rounded-full bg-bone/10 px-3 py-1 text-bone/95">Placeholder</span>
      </div>
      <div className="mt-16">
        <h3 className="font-display text-[clamp(2.2rem,4vw,3.4rem)] uppercase leading-[0.9] text-bone/95">{title}</h3>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-bone/85">{text}</p>
        <a
          href="/#book"
          onClick={linkHandler(go, "/#book")}
          className="mt-6 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-blood hover:text-bone"
        >
          Have an idea? Start a project →
        </a>
      </div>
    </div>
  );
}

export default function Projects() {
  const root = useRef<HTMLElement>(null);
  const [filter, setFilter] = useState<Filter>("All");

  const shown = useMemo(() => (filter === "All" ? caseStudies : caseStudies.filter((p) => p.category === filter)), [filter]);
  const holes = useMemo(() => placeholders.filter((h) => filter === "All" || h.category === filter), [filter]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".pj-line", { yPercent: 110, duration: 1.3, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: root.current, start: "top 88%" } });
    }, root);
    return () => ctx.revert();
  }, []);

  // Cinematic re-entry whenever the filter changes
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(".pj-card", { y: 60, opacity: 0, rotateX: 12 }, { y: 0, opacity: 1, rotateX: 0, duration: 1, ease: "expo.out", stagger: 0.08, clearProps: "transform" });
    }, root);
    return () => ctx.revert();
  }, [filter]);

  const counts = (c: Filter) => (c === "All" ? caseStudies.length : caseStudies.filter((p) => p.category === c).length);

  return (
    <section ref={root} id="projects" className="relative px-5 py-32 sm:px-10 sm:py-40" aria-labelledby="projects-title">
      <Chapter n={3} name="Featured projects" className="mb-8" />
      <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
        <h2 id="projects-title" className="leading-[0.9]">
          <span className="block overflow-hidden">
            <span className="pj-line block font-display text-[clamp(3.2rem,8.5vw,8.5rem)] uppercase">Real work.</span>
          </span>
          <span className="-ml-3 block overflow-hidden pl-3">
            <span className="pj-line block pb-[0.18em] font-serif text-[clamp(3rem,8vw,8rem)] italic">
              <span className="text-gradient -ml-[0.1em] pl-[0.1em] pr-[0.08em]">No mock-ups.</span>
            </span>
          </span>
        </h2>
        <p className="readable max-w-sm text-bone/90">
          Every project here was designed and built by KNC and is live today. Categories without a shipped project yet are marked as placeholders, never filled with fake work.
        </p>
      </div>

      <div className="mt-12 flex flex-wrap gap-2" role="tablist" aria-label="Filter projects by category">
        {(["All", ...categories] as Filter[]).map((c) => (
          <button
            key={c}
            role="tab"
            aria-selected={filter === c}
            onClick={() => setFilter(c)}
            className={`rounded-full border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.15em] transition-colors ${
              filter === c ? "border-blood bg-blood text-ink" : "border-bone/30 text-bone/90 hover:border-bone/40 hover:text-bone"
            }`}
          >
            {c} <span className={filter === c ? "text-ink/95" : "text-bone/70"}>{counts(c)}</span>
          </button>
        ))}
      </div>

      <div className="mt-10 grid gap-6 [perspective:1600px] lg:grid-cols-2">
        {shown.map((p, i) => (
          <div key={p.slug} className={i === 0 && filter === "All" ? "lg:col-span-2" : ""}>
            <ProjectCard p={p} big={i === 0 && filter === "All"} />
          </div>
        ))}
        {holes.map((h) => (
          <PlaceholderCard key={h.title} {...h} />
        ))}
      </div>
    </section>
  );
}
