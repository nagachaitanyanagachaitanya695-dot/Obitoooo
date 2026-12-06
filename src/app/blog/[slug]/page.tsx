import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Reveal from "@/components/ui/Reveal";
import { posts, getPost } from "@/content/posts";

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return { title: "Not found" };
  return { title: post.title, description: post.excerpt };
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const more = posts.filter((p) => p.slug !== post.slug).slice(0, 3);

  return (
    <article className="mx-auto max-w-3xl px-5 pb-10 pt-36">
      <Reveal>
        <Link href="/blog" className="text-sm text-muted hover:text-foreground">
          ← Back to blog
        </Link>
        <div className="mt-6 flex items-center gap-3 text-xs text-muted">
          <span className="rounded-full border border-white/10 px-2.5 py-1">{post.tag}</span>
          <span>{formatDate(post.date)}</span>
          <span>· {post.readingTime} read</span>
        </div>
        <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          {post.title}
        </h1>
      </Reveal>

      <Reveal delay={0.1}>
        <div className={`mt-10 h-56 rounded-3xl bg-gradient-to-br ${post.gradient}`}>
          <div className="h-full w-full rounded-3xl bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.3),transparent_55%)]" />
        </div>
      </Reveal>

      <div className="prose-invert mt-10 space-y-6">
        {post.content.map((para, i) => (
          <Reveal key={i} delay={0.04 * i}>
            <p className="text-lg leading-relaxed text-foreground/90">{para}</p>
          </Reveal>
        ))}
      </div>

      {/* More posts */}
      <section className="mt-20 border-t border-white/10 pt-12">
        <h2 className="text-xl font-semibold">More reading</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {more.map((p) => (
            <Link
              key={p.slug}
              href={`/blog/${p.slug}`}
              className="glass glow-hover group rounded-2xl p-5"
            >
              <div className={`h-20 rounded-xl bg-gradient-to-br ${p.gradient}`} />
              <h3 className="mt-4 text-sm font-medium transition-colors group-hover:text-gradient">
                {p.title}
              </h3>
            </Link>
          ))}
        </div>
      </section>
    </article>
  );
}
