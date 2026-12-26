"use client";

import { site } from "@/content/site";
import { linkHandler, useGo } from "@/lib/nav";
import Magnetic from "./Magnetic";

/** Conversion band: one clear next step, plus a direct WhatsApp line. */
export default function CtaBand({
  kicker = "Ready when you are",
  title = "Let's build something",
  accent = "unforgettable.",
  text = "Tell me what you need. You'll get an honest reply with scope, timeline and a fixed price, usually within a day.",
}: {
  kicker?: string;
  title?: string;
  accent?: string;
  text?: string;
}) {
  const go = useGo();
  const wa = `${site.whatsapp}?text=${encodeURIComponent(`Hi ${site.name}! I found you on ${site.domain} and I'd like to talk about a project.`)}`;
  return (
    <section className="relative px-5 py-24 sm:px-10" aria-label="Start a project">
      <div className="glow-border glass relative overflow-hidden rounded-[2rem] px-6 py-14 text-center sm:px-12 sm:py-20">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[50vmin] w-[50vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blood/15 blur-[90px]" />
        <div className="relative font-mono text-[11px] uppercase tracking-[0.3em] text-blood">{kicker}</div>
        <h2 className="relative mt-5 font-display text-[clamp(2.6rem,7vw,6.5rem)] uppercase leading-[0.9]">
          {title} <span className="block font-serif normal-case italic text-gradient -ml-[0.1em] pl-[0.1em] pr-[0.08em]">{accent}</span>
        </h2>
        <p className="relative mx-auto mt-6 max-w-lg text-bone/90">{text}</p>
        <div className="relative mt-10 flex flex-wrap items-center justify-center gap-3">
          <Magnetic strength={0.3}>
            <a
              href="/#book"
              onClick={linkHandler(go, "/#book")}
              data-cursor="START"
              className="btn-glow inline-block rounded-full bg-blood px-7 py-4 font-mono text-xs font-medium uppercase tracking-[0.2em] text-ink"
            >
              Start a project →
            </a>
          </Magnetic>
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-bone/40 px-7 py-4 font-mono text-xs uppercase tracking-[0.2em] text-bone transition-colors hover:border-bone"
          >
            Chat on WhatsApp ↗
          </a>
        </div>
      </div>
    </section>
  );
}
