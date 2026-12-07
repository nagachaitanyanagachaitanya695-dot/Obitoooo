"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { packages, projectTypes, site, timelines } from "@/content/site";
import { money, sendViaInstagram, sendViaWhatsApp } from "@/lib/cart";
import { BOOK_EVENT } from "./Ads";
import Chapter from "./Chapter";
import Tilt from "../Tilt";

function Chips({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          type="button"
          key={o}
          onClick={() => onChange(o)}
          className={`rounded-full border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors ${
            value === o ? "border-blood bg-blood text-ink" : "border-bone/15 text-bone/70 hover:border-bone/40"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

const field =
  "w-full rounded-2xl border border-bone/12 bg-ink/60 px-4 py-3.5 text-bone outline-none transition-colors placeholder:text-bone/30 focus:border-blood";

export default function Booking() {
  const root = useRef<HTMLElement>(null);
  const [pkg, setPkg] = useState("studio");
  const [type, setType] = useState(projectTypes[1]);
  const [when, setWhen] = useState(timelines[1]);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [details, setDetails] = useState("");
  const [sent, setSent] = useState(false);

  // Other sections (e.g. "Order" on an ad) can prefill the form
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ type?: string; pkg?: string; note?: string }>).detail;
      if (d.type) setType(d.type);
      if (d.pkg) setPkg(d.pkg);
      if (d.note) setDetails((v) => (v.includes(d.note!) ? v : `${d.note}\n${v}`.trim()));
      setSent(false);
    };
    window.addEventListener(BOOK_EVENT, on);
    return () => window.removeEventListener(BOOK_EVENT, on);
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".b-line", { yPercent: 110, duration: 1.3, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: root.current, start: "top 75%" } });
      gsap.from(".b-pkg", { y: 100, opacity: 0, rotateY: -20, duration: 1.3, ease: "expo.out", stagger: 0.1, scrollTrigger: { trigger: ".b-pkgs", start: "top 85%" } });
      gsap.from(".b-form", { y: 80, opacity: 0, duration: 1.3, ease: "expo.out", scrollTrigger: { trigger: ".b-form", start: "top 88%" } });
    }, root);
    return () => ctx.revert();
  }, []);

  const chosen = packages.find((p) => p.id === pkg)!;

  const bookingMessage = () =>
    [
      `Hi ${site.name}! I'd like to book a project.`,
      `Package: ${chosen.name} (from ${money(chosen.from)})`,
      `Project: ${type}`,
      `Timeline: ${when}`,
      name && `Name: ${name}`,
      contact && `Contact: ${contact}`,
      details && `\nDetails:\n${details}`,
    ]
      .filter(Boolean)
      .join("\n")
      .replace("project.\n", "project.\n\n");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    sendViaWhatsApp(bookingMessage());
    setSent(true);
  };

  return (
    <section ref={root} id="book" className="relative px-5 py-32 sm:px-10 sm:py-40">
      <Chapter n={5} name="Booking" className="mb-8" />
      <h2 className="leading-[0.9]">
        <span className="block overflow-hidden">
          <span className="b-line block font-display text-[clamp(3.2rem,8.5vw,8.5rem)] uppercase">Book your</span>
        </span>
        <span className="block overflow-hidden pb-[0.1em]">
          <span className="b-line block font-serif text-[clamp(3rem,8vw,8rem)] italic">
            <span className="text-gradient pr-[0.08em]">3D website.</span>
          </span>
        </span>
      </h2>

      <div className="b-pkgs mt-16 grid gap-5 [perspective:1400px] lg:grid-cols-3">
        {packages.map((p) => {
          const active = p.id === pkg;
          return (
            <div key={p.id} className="b-pkg">
              <Tilt className={`h-full rounded-3xl ${active ? "bg-blood text-ink" : "glass"}`} max={6}>
                <button type="button" onClick={() => setPkg(p.id)} className="flex h-full w-full flex-col p-7 text-left" data-cursor={active ? "" : "PICK"}>
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em]">
                    <span className={active ? "text-ink/70" : "text-ash"}>{p.time}</span>
                    {p.featured && <span className={`rounded-full px-2.5 py-1 ${active ? "bg-ink text-bone" : "bg-bone text-ink"}`}>Popular</span>}
                  </div>
                  <div className="mt-8 font-display text-5xl uppercase leading-none">{p.name}</div>
                  <div className={`mt-1 font-serif text-2xl italic ${active ? "text-ink/80" : "text-bone/70"}`}>{p.tagline}</div>
                  <div className="mt-6 font-mono text-sm">
                    from <span className="font-display text-3xl">{money(p.from)}</span>
                  </div>
                  <ul className={`mt-6 space-y-2 text-sm ${active ? "text-ink/85" : "text-bone/65"}`}>
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2">
                        <span className={active ? "text-ink" : "text-blood"}>✦</span>
                        {f}
                      </li>
                    ))}
                  </ul>
                  <div className={`mt-8 font-mono text-[11px] uppercase tracking-[0.18em] ${active ? "text-ink" : "text-bone/50"}`}>
                    {active ? "✓ Selected" : "Select →"}
                  </div>
                </button>
              </Tilt>
            </div>
          );
        })}
      </div>

      <form onSubmit={submit} className="b-form glass mt-8 grid gap-8 rounded-3xl p-6 sm:p-10 lg:grid-cols-2">
        <div className="space-y-8">
          <div>
            <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-ash">What are we building?</div>
            <Chips options={projectTypes} value={type} onChange={setType} />
          </div>
          <div>
            <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-ash">When do you need it?</div>
            <Chips options={timelines} value={when} onChange={setWhen} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input className={field} placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Your name" />
            <input className={field} placeholder="Your Instagram @ or email" value={contact} onChange={(e) => setContact(e.target.value)} aria-label="Your Instagram handle or email" />
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <textarea
            className={`${field} min-h-40 flex-1 resize-none`}
            placeholder="Tell me about your brand, the vibe you want, links you love…"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            aria-label="Project details"
            data-lenis-prevent
          />
          <button
            type="submit"
            data-cursor="SEND"
            className="btn-glow rounded-full bg-blood py-4 font-mono text-xs font-medium uppercase tracking-[0.2em] text-ink transition-transform hover:scale-[1.02]"
          >
            {sent ? "Sent — open WhatsApp again ↗" : `Book ${chosen.name} on WhatsApp ↗`}
          </button>
          <button
            type="button"
            onClick={() => sendViaInstagram(bookingMessage())}
            className="rounded-full border border-bone/20 py-3.5 font-mono text-[11px] uppercase tracking-[0.2em] text-bone/80 transition-colors hover:border-blood hover:text-bone"
          >
            Or via Instagram DM ↗
          </button>
          <p className="text-center text-xs text-bone/45">
            WhatsApp opens with your request already written. Just hit send.          </p>
        </div>
      </form>
    </section>
  );
}
