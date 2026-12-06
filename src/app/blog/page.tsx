import type { Metadata } from "next";
import Link from "next/link";
import Reveal from "@/components/ui/Reveal";
import { posts } from "@/content/posts";

export const metadata: Metadata = {
  title: "Blog",
  description: "Notes on 3D, motion design, and building for the modern web.",
};

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function BlogPage() {
  const [featured, ...rest] = posts;

  return (
    <div className="mx-auto max-w-6xl px-5 pb-10 pt-36">
      <Reveal>
        <p className="text-sm font-medium text-cyan">The journal</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-6xl">
          Ideas, <span className="text-gradient">experiments</span> & notes
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted">
          What we&apos;re learning about 3D, motion, performance, and brand on the web.
        </p>
      </Reveal>

      {/* Featured */}
      <Reveal delay={0.1}>
        <Link
          href={`/blog/${featured.slug}`}
          className="glass glow-hover group mt-12 grid overflow-hidden rounded-3xl md:grid-cols-2"
        >
          <div className={`relative min-h-56 bg-gradient-to-br ${featured.gradient}`}>
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.3),transparent_55%)]" />
            <span className="absolute left-5 top-5 rounded-full bg-black/40 px-3 py-1 text-xs text-white backdrop-blur">
              Featured
            </span>
          </div>
          <div className="p-8">
            <div className="flex items-center gap-3 text-xs text-muted">
              <span className="rounded-full border border-white/10 px-2.5 py-1">{featured.tag}</span>
              <span>{formatDate(featured.date)}</span>
              <span>· {featured.readingTime}</span>
            </div>
            <h2 className="mt-4 text-2xl font-semibold transition-colors group-hover:text-gradient">
              {featured.title}
            </h2>
            <p className="mt-3 text-sm text-muted">{featured.excerpt}</p>
            <span className="mt-6 inline-block text-sm text-cyan">Read article →</span>
          </div>
        </Link>
      </Reveal>

      {/* Grid */}
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((p, i) => (
          <Reveal key={p.slug} delay={i * 0.06}>
            <Link
              href={`/blog/${p.slug}`}
              className="glass glow-hover group flex h-full flex-col overflow-hidden rounded-3xl"
            >
              <div className={`h-36 bg-gradient-to-br ${p.gradient}`} />
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span className="rounded-full border border-white/10 px-2.5 py-1">{p.tag}</span>
                  <span>{p.readingTime}</span>
                </div>
                <h3 className="mt-4 text-lg font-semibold transition-colors group-hover:text-gradient">
                  {p.title}
                </h3>
                <p className="mt-2 flex-1 text-sm text-muted">{p.excerpt}</p>
                <span className="mt-4 text-xs text-muted">{formatDate(p.date)}</span>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
