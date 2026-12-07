"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { products } from "@/content/site";
import { cartStore, money, toast, useCart } from "@/lib/cart";
import Chapter from "./Chapter";
import ProductArt from "./ProductArt";
import Tilt from "../Tilt";

export default function Shop() {
  const root = useRef<HTMLElement>(null);
  const cart = useCart();

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".s-line", { yPercent: 110, duration: 1.3, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: root.current, start: "top 75%" } });
      gsap.utils.toArray<HTMLElement>(".s-card").forEach((card, i) => {
        gsap.from(card, {
          y: 120,
          rotateX: 25,
          opacity: 0,
          duration: 1.3,
          delay: (i % 3) * 0.1,
          ease: "expo.out",
          scrollTrigger: { trigger: card, start: "top 92%" },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const add = (id: string, name: string) => {
    cartStore.add(id);
    toast(`${name} added to cart`);
  };

  return (
    <section ref={root} id="shop" className="relative px-5 py-32 sm:px-10 sm:py-40">
      <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
        <div>
          <Chapter n={3} name="Shop" className="mb-8" />
          <h2 className="leading-[0.88]">
            <span className="block overflow-hidden">
              <span className="s-line block font-display text-[clamp(3.4rem,9vw,9rem)] uppercase">The Armory</span>
            </span>
            <span className="block overflow-hidden pb-[0.1em]">
              <span className="s-line block font-serif text-[clamp(2.2rem,5vw,5rem)] italic text-bone/85">
                templates, kits &amp; <span className="text-blood">3D heroes</span>
              </span>
            </span>
          </h2>
        </div>
        <p className="max-w-sm text-bone/65">
          Ready-made, production-grade code from the same toolkit behind this site. Buy once, own it, ship it this week.
        </p>
      </div>

      <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => {
          const inCart = cart[p.id] ?? 0;
          return (
            <div key={p.id} className="s-card">
              <Tilt className="glass overflow-hidden rounded-3xl">
                <div className="relative aspect-[4/3] overflow-hidden rounded-t-3xl">
                  <ProductArt i={p.art} />
                  {p.badge && (
                    <span className="absolute left-4 top-4 rounded-full bg-bone px-3 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-ink">
                      {p.badge}
                    </span>
                  )}
                  <span className="glass absolute right-4 top-4 rounded-full px-3 py-1 font-mono text-xs text-bone">{money(p.price)}</span>
                </div>
                <div className="p-6 [transform:translateZ(30px)]">
                  <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-blood">{p.kind}</div>
                  <h3 className="mt-2 font-serif text-4xl italic leading-none">{p.name}</h3>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {p.tags.map((t) => (
                      <span key={t} className="rounded-full border border-bone/15 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-bone/60">
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="mt-6 flex items-center gap-3">
                    <button
                      onClick={() => add(p.id, p.name)}
                      data-cursor="ADD"
                      className="flex-1 rounded-full bg-bone py-3 font-mono text-xs uppercase tracking-[0.18em] text-ink transition-colors hover:bg-blood"
                    >
                      {inCart ? `Add another (${inCart})` : "Add to cart"}
                    </button>
                    {inCart > 0 && (
                      <button
                        onClick={() => cartStore.setOpen(true)}
                        className="rounded-full border border-bone/20 px-4 py-3 font-mono text-xs uppercase tracking-[0.18em] text-bone hover:border-bone"
                      >
                        Cart
                      </button>
                    )}
                  </div>
                </div>
              </Tilt>
            </div>
          );
        })}
      </div>
    </section>
  );
}
