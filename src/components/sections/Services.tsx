"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { servicePages } from "@/content/services";
import { studioServices } from "@/content/studio";
import { money } from "@/lib/cart";
import { requestBooking } from "@/lib/booking";
import Chapter from "./Chapter";
import Tilt from "../Tilt";

const SERVICE_FOR: Record<string, string> = {
  web: "3D / cinematic website",
  business: "Business website",
  store: "E-commerce store",
  app: "Web app / AI application",
  brand: "Branding & identity",
  ads: "Ad / video",
};

export default function Services() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".sv-line", { yPercent: 110, duration: 1.3, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: root.current, start: "top 88%" } });
      gsap.from(".sv-card", { y: 80, opacity: 0, duration: 1.2, ease: "expo.out", stagger: 0.07, scrollTrigger: { trigger: ".sv-grid", start: "top 85%" } });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="services" className="relative px-5 py-32 sm:px-10 sm:py-40" aria-labelledby="services-title">
      <Chapter n={4} name="Services" className="mb-8" />
      <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
        <h2 id="services-title" className="leading-[0.9]">
          <span className="block overflow-hidden">
            <span className="sv-line block font-display text-[clamp(3.2rem,8.5vw,8.5rem)] uppercase">What KNC</span>
          </span>
          <span className="-ml-3 block overflow-hidden pl-3">
            <span className="sv-line block pb-[0.18em] font-serif text-[clamp(3rem,8vw,8rem)] italic">
              <span className="text-gradient -ml-[0.1em] pl-[0.1em] pr-[0.08em]">builds for you.</span>
            </span>
          </span>
        </h2>
        <p className="readable max-w-sm text-bone/90">
          From a single cinematic landing page to a full store or web app. Every project is designed and coded by hand, then tested on phones, tablets and desktops before launch.
        </p>
      </div>

      <div className="sv-grid mt-16 grid gap-5 [perspective:1400px] sm:grid-cols-2 lg:grid-cols-3">
        {studioServices.map((s, i) => {
          const page = servicePages.find((x) => x.id === s.id);
          return (
          <div key={s.id} className="sv-card">
            <Tilt className="glass flex h-full flex-col rounded-3xl p-7" max={6}>
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.25em] text-ash">
                <span className="text-blood">{String(i + 1).padStart(2, "0")}</span>
                <span>{s.from ? `from ${money(s.from)}` : "Quoted per project"}</span>
              </div>
              <h3 className="mt-10 font-serif text-[2.1rem] italic leading-none">
                {page ? (
                  <Link href={`/services/${page.slug}`} className="transition-colors hover:text-blood">
                    {s.title}
                  </Link>
                ) : (
                  s.title
                )}
              </h3>
              <p className="mt-4 flex-1 text-sm leading-relaxed text-bone/85">{s.text}</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                <button
                  onClick={() => requestBooking({ service: SERVICE_FOR[s.id] })}
                  data-cursor="START"
                  className="rounded-full border border-blood px-4 py-2 font-mono text-[11px] uppercase tracking-[0.15em] text-blood transition-colors hover:bg-blood hover:text-ink"
                >
                  Enquire →
                </button>
                {page && (
                  <Link href={`/services/${page.slug}`} className="py-2 font-mono text-[11px] uppercase tracking-[0.15em] text-bone/90 transition-colors hover:text-bone">
                    Prices &amp; details<span className="sr-only"> for {s.title}</span>
                  </Link>
                )}
              </div>
            </Tilt>
          </div>
          );
        })}
      </div>
    </section>
  );
}
