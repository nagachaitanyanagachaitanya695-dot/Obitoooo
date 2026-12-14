import Link from "next/link";
import { legalUpdated } from "@/content/studio";

export type LegalSection = { h: string; p?: string[]; list?: string[] };

/** Shared layout for the policy pages: readable column, numbered sections, cross-links. */
export default function LegalPage({ kicker, title, intro, sections }: { kicker: string; title: string; intro: string; sections: LegalSection[] }) {
  const others = [
    { href: "/privacy", label: "Privacy Policy" },
    { href: "/terms", label: "Terms & Conditions" },
    { href: "/refunds", label: "Refund & Cancellation" },
  ];
  return (
    <main id="main" className="relative px-5 pb-24 pt-32 sm:px-10 sm:pt-40">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="reveal inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-bone/60 hover:text-bone">
          ← Back to Obito
        </Link>
        <div className="reveal mt-10 font-mono text-[11px] uppercase tracking-[0.3em] text-blood" style={{ animationDelay: "80ms" }}>
          {kicker}
        </div>
        <h1 className="reveal mt-4 font-display text-[clamp(3rem,9vw,7rem)] uppercase leading-[0.88]" style={{ animationDelay: "140ms" }}>
          {title}
        </h1>
        <p className="reveal mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-bone/45" style={{ animationDelay: "180ms" }}>
          Last updated {legalUpdated}
        </p>
        <p className="reveal readable mt-8 text-lg leading-relaxed text-bone/80" style={{ animationDelay: "220ms" }}>
          {intro}
        </p>

        <div className="glass mt-12 rounded-3xl p-6 sm:p-10">
          {sections.map((s, i) => (
            <section key={s.h} className="border-b border-bone/10 py-7 first:pt-0 last:border-0 last:pb-0">
              <h2 className="flex items-baseline gap-3 font-display text-2xl uppercase leading-tight sm:text-3xl">
                <span className="font-mono text-xs text-blood">{String(i + 1).padStart(2, "0")}</span>
                {s.h}
              </h2>
              {s.p?.map((t) => (
                <p key={t} className="mt-4 leading-relaxed text-bone/75">
                  {t}
                </p>
              ))}
              {s.list && (
                <ul className="mt-4 space-y-2 text-bone/75">
                  {s.list.map((t) => (
                    <li key={t} className="flex gap-3 leading-relaxed">
                      <span className="text-blood">·</span>
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <nav aria-label="Other policies" className="mt-10 flex flex-wrap gap-3">
          {others.map((o) => (
            <Link
              key={o.href}
              href={o.href}
              className="rounded-full border border-bone/20 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.15em] text-bone/70 transition-colors hover:border-blood hover:text-bone"
            >
              {o.label}
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
