"use client";

import { useEffect, useRef, useState } from "react";
import { channels, CONTACT_EVENT } from "@/lib/contact";
import { getLenis } from "@/lib/lenis";
import ChannelIcon from "./ChannelIcon";
import Tilt from "./Tilt";

/** Full-screen picker: WhatsApp, Instagram or Email. Each opens the app directly. */
export default function ContactSheet() {
  const [open, setOpen] = useState(false);
  const wasOpen = useRef(false);

  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener(CONTACT_EVENT, on);
    return () => window.removeEventListener(CONTACT_EVENT, on);
  }, []);

  useEffect(() => {
    const l = getLenis();
    if (open) l?.stop();
    else if (wasOpen.current) l?.start();
    wasOpen.current = open;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Contact options"
      aria-hidden={!open}
      className={`fixed inset-0 z-[85] flex items-center justify-center px-5 transition-[visibility] duration-700 ${open ? "visible" : "invisible"}`}
    >
      <div
        onClick={() => setOpen(false)}
        className={`absolute inset-0 bg-black/85 backdrop-blur-xl transition-opacity duration-700 ${open ? "opacity-100" : "opacity-0"}`}
      />
      {/* glowing red core behind the options */}
      <div
        className={`pointer-events-none absolute left-1/2 top-1/2 h-[60vmin] w-[60vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blood/20 blur-[90px] transition-all duration-1000 ${
          open ? "scale-100 opacity-100" : "scale-50 opacity-0"
        }`}
      />

      <div className="relative w-full max-w-4xl [perspective:1400px]">
        <div
          className={`mb-10 text-center transition-all duration-700 [transition-timing-function:cubic-bezier(.2,1,.3,1)] ${
            open ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"
          }`}
        >
          <div className="font-mono text-[11px] uppercase tracking-[0.3em] text-blood">Contact</div>
          <h2 className="mt-3 font-display text-[clamp(3rem,8vw,6.5rem)] uppercase leading-[0.85]">
            Let&apos;s <span className="text-gradient pr-[0.05em]">talk.</span>
          </h2>
          <p className="mt-4 text-bone/60">Pick how you want to reach me. It opens the app straight away.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {channels.map((c, i) => (
            <div
              key={c.id}
              className="transition-all duration-[900ms] [transition-timing-function:cubic-bezier(.2,1,.3,1)]"
              style={{
                transitionDelay: open ? `${120 + i * 90}ms` : "0ms",
                transform: open ? "none" : "translateY(80px) rotateX(-60deg)",
                opacity: open ? 1 : 0,
              }}
            >
              <Tilt className="glass glow-border h-full rounded-3xl" max={14}>
                <a
                  href={c.href}
                  target={c.external ? "_blank" : undefined}
                  rel={c.external ? "noreferrer" : undefined}
                  onClick={() => setOpen(false)}
                  data-cursor="OPEN"
                  className="group flex h-full items-center gap-5 p-5 [transform-style:preserve-3d] sm:flex-col sm:items-start sm:p-7"
                >
                  <span className="relative grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-blood to-crimson text-ink shadow-[0_15px_40px_-10px_rgba(255,43,63,0.8)] transition-transform duration-500 [transform:translateZ(40px)] group-hover:scale-110 group-hover:-rotate-6 sm:h-20 sm:w-20">
                    <ChannelIcon id={c.id} className="h-8 w-8 sm:h-10 sm:w-10" />
                  </span>
                  <span className="[transform:translateZ(25px)]">
                    <span className="block font-display text-3xl uppercase leading-none sm:mt-6 sm:text-4xl">{c.label}</span>
                    <span className="mt-2 block text-sm text-bone/55">{c.line}</span>
                  </span>
                  <span className="ml-auto font-mono text-lg text-blood transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 sm:ml-0 sm:mt-auto sm:pt-6">↗</span>
                </a>
              </Tilt>
            </div>
          ))}
        </div>

        <button
          onClick={() => setOpen(false)}
          className={`mx-auto mt-10 block rounded-full border border-bone/20 px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] text-bone/70 transition-all duration-700 hover:border-bone hover:text-bone ${
            open ? "opacity-100" : "opacity-0"
          }`}
        >
          Close ✕
        </button>
      </div>
    </div>
  );
}
