"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { gsap } from "@/lib/gsap";
import { dealText, deals } from "@/content/deals";
import { packages } from "@/content/site";
import { comparison, terms } from "@/content/studio";
import { money } from "@/lib/cart-text";
import { bestPrice, offer, priceNow } from "@/content/store";
import { requestBooking } from "@/lib/booking";
import { useNewYear } from "@/lib/season";
import DragRow from "../DragRow";
import Chapter from "./Chapter";
import Tilt from "../Tilt";

export default function Pricing() {
  const root = useRef<HTMLElement>(null);
  const party = useNewYear();

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".pc-line", { yPercent: 110, duration: 1.3, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: root.current, start: "top 88%" } });
      gsap.from(".pc-pkg", { y: 100, opacity: 0, rotateY: -18, duration: 1.3, ease: "expo.out", stagger: 0.1, scrollTrigger: { trigger: ".pc-pkgs", start: "top 85%" } });
      gsap.from(".pc-fade", { y: 50, opacity: 0, duration: 1.1, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: ".pc-more", start: "top 88%" } });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="pricing" className="relative px-5 py-32 sm:px-10 sm:py-40" aria-labelledby="pricing-title">
      <Chapter n={9} name="Pricing" className="mb-8" />
      <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
        <h2 id="pricing-title" className="leading-[0.9]">
          <span className="block overflow-hidden">
            <span className="pc-line block font-display text-[clamp(3.2rem,8.5vw,8.5rem)] uppercase">Clear prices.</span>
          </span>
          <span className="-ml-3 block overflow-hidden pl-3">
            <span className="pc-line block pb-[0.18em] font-serif text-[clamp(3rem,8vw,8rem)] italic">
              <span className="text-gradient -ml-[0.1em] pl-[0.1em] pr-[0.08em]">Fixed quotes.</span>
            </span>
          </span>
        </h2>
        <p className="readable max-w-sm text-bone/90">
          Pick a starting point. You get a written, fixed quote for your exact scope before any work starts, and the price doesn&apos;t change unless the scope does.
        </p>
      </div>

      {/* Packages */}
      <div className="pc-pkgs mt-16 grid gap-5 [perspective:1400px] lg:grid-cols-3">
        {packages.map((p) => (
          <div key={p.id} className="pc-pkg">
            <Tilt className={`flex h-full flex-col rounded-3xl p-7 ${p.featured ? "bg-blood text-ink" : "glass"}`} max={6}>
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.2em]">
                <span className={p.featured ? "text-ink/95" : "text-ash"}>Delivery {p.time}</span>
                {p.featured && <span className="rounded-full bg-ink px-2.5 py-1 text-bone">Most popular</span>}
              </div>
              <h3 className="mt-8 font-display text-5xl uppercase leading-none">{p.name}</h3>
              <div className={`mt-1 font-serif text-2xl italic ${p.featured ? "text-ink/95" : "text-bone/90"}`}>{p.tagline}</div>
              <div className="mt-6 font-mono text-sm">
                from <span className="font-display text-4xl">{money(priceNow(offer(`web-${p.id}`)!, party))}</span>
                {party && <s className="ml-2.5 opacity-75">{money(p.from)}</s>}
              </div>
              <div className={`mt-1.5 text-sm font-medium ${p.featured ? "text-ink" : "text-ember"}`}>{money(bestPrice(offer(`web-${p.id}`)!, party))} with {party ? "all" : "both"} offers</div>
              <ul className={`mt-6 flex-1 space-y-2 text-sm ${p.featured ? "text-ink/95" : "text-bone/90"}`}>
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <span className={p.featured ? "text-ink" : "text-blood"}>✦</span>
                    {f}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => requestBooking({ pkg: p.id, service: "3D / cinematic website" })}
                data-cursor="CHOOSE"
                className={`mt-8 rounded-full py-3.5 font-mono text-[11px] uppercase tracking-[0.2em] transition-colors ${
                  p.featured ? "bg-ink text-bone hover:bg-ink/80" : "border border-bone/40 text-bone hover:border-blood hover:text-blood"
                }`}
              >
                Choose {p.name} →
              </button>
            </Tilt>
          </div>
        ))}
      </div>

      <p className="readable mt-6 max-w-3xl text-bone/95">
        <b className="font-medium text-ember">{party ? `${deals.newYear.percent}% off for New Year, ${deals.follow}% for followers` : `${deals.follow}% off`} and a first-order gift.</b> {party && dealText.newYear} {dealText.follow} {dealText.first} {dealText.both}
      </p>

      {/* Comparison */}
      <DragRow className="pc-more mt-16 rounded-3xl border border-bone/20">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <caption className="sr-only">Package comparison</caption>
          <thead>
            <tr className="border-b border-bone/20 bg-bone/[0.03]">
              <th scope="col" className="px-5 py-4 font-mono text-[11px] font-normal uppercase tracking-[0.2em] text-ash">
                Compare packages
              </th>
              {packages.map((p) => (
                <th key={p.id} scope="col" className={`px-5 py-4 font-display text-xl font-normal uppercase ${p.featured ? "text-blood" : ""}`}>
                  {p.name}
                  <div className="font-mono text-[11px] normal-case tracking-normal text-bone/85">from {money(p.from)}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {comparison.map((r) => (
              <tr key={r.row} className="border-b border-bone/5 last:border-0">
                <th scope="row" className="px-5 py-3.5 font-normal text-bone/90">
                  {r.row}
                </th>
                {r.values.map((v, i) => (
                  <td key={i} className={`px-5 py-3.5 ${v === "—" ? "text-bone/70" : v === "✓" ? "text-blood" : "text-bone"}`}>
                    {v === "✓" ? <span aria-label="Included">✓</span> : v === "—" ? <span aria-label="Not included">—</span> : v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </DragRow>

      {/* Terms at a glance */}
      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        {[
          { title: "Payment terms", items: terms.payment },
          { title: "Revisions", items: terms.revisions },
          { title: "Timelines", items: terms.timelines },
        ].map((b) => (
          <div key={b.title} className="pc-fade glass rounded-3xl p-7">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.25em] text-blood">{b.title}</h3>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-bone/90">
              {b.items.map((t) => (
                <li key={t} className="flex gap-2">
                  <span className="text-blood">·</span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="pc-fade mt-6 text-sm text-bone/80">
        Full details in the{" "}
        <Link href="/terms" className="text-bone/95 underline underline-offset-4 hover:text-blood">
          Terms &amp; Conditions
        </Link>{" "}
        and{" "}
        <Link href="/refunds" className="text-bone/95 underline underline-offset-4 hover:text-blood">
          Refund &amp; Cancellation Policy
        </Link>
        . Ads and branding are quoted per project; see Services and Ads above for starting prices.
      </p>
    </section>
  );
}
