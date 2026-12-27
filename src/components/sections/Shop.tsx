"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { products } from "@/content/site";
import { cartId, cartStore, money, toast, useCart } from "@/lib/cart";
import Chapter from "./Chapter";
import Near from "../Near";
import ProductBox from "../ProductBox";
import Tilt from "../Tilt";
import Magnetic from "../Magnetic";

export default function Shop() {
  const root = useRef<HTMLElement>(null);
  const cart = useCart();
  const [sel, setSel] = useState<Record<string, string>>({});

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".s-line", { yPercent: 110, duration: 1.3, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: root.current, start: "top 88%" } });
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
  const variantOf = (p: (typeof products)[number]) => p.variants?.find((v) => v.id === sel[p.id]) ?? p.variants?.[0];

  return (
    <section ref={root} id="shop" className="relative px-5 py-32 sm:px-10 sm:py-40">
      <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
        <div>
          <Chapter n={5} name="Shop" className="mb-8" />
          <h2 className="leading-[0.88]">
            <span className="block overflow-hidden">
              <span className="s-line block font-display text-[clamp(3.4rem,9vw,9rem)] uppercase">The Store</span>
            </span>
            <span className="-ml-3 block overflow-hidden pl-3">
              <span className="s-line block pb-[0.18em] font-serif text-[clamp(2.2rem,5vw,5rem)] italic text-bone/95">
                fresh drops, <span className="text-gradient -ml-[0.1em] pl-[0.1em] pr-[0.08em]">made to stand out</span>
              </span>
            </span>
          </h2>
        </div>
        <div className="max-w-sm">
          <p className="text-bone/85">Spin every piece in 3D, drag it, flick it. Add what you like to the cart and order straight on WhatsApp.</p>
          <Link href="/shop" className="mt-4 inline-block py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-bone transition-colors hover:text-blood">
            Compare all products <span aria-hidden>→</span>
          </Link>
        </div>
      </div>

      <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => {
          const v = variantOf(p);
          const id = cartId(p.id, v?.id);
          const label = v ? `${p.name} (${v.label})` : p.name;
          const price = v?.price ?? p.price;
          const inCart = cart[id] ?? 0;
          return (
            <div key={p.id} className="s-card">
              <Tilt className="glass overflow-hidden rounded-3xl">
                <div
                  className="relative aspect-[4/3] overflow-hidden rounded-t-3xl"
                  style={{ background: `radial-gradient(70% 70% at 50% 45%, hsl(${p.hue} 90% 14% / 0.9), #010001 75%)` }}
                >
                  <Near className="absolute inset-0">
                    <ProductBox p={p} />
                  </Near>
                  {p.badge && (
                    <span className="pointer-events-none absolute left-4 top-4 z-10 rounded-full bg-bone px-3 py-1 font-mono text-[11px] uppercase tracking-[0.15em] text-ink">
                      {p.badge}
                    </span>
                  )}
                  <span className="glass pointer-events-none absolute right-4 top-4 rounded-full px-3 py-1 font-mono text-xs text-bone">{price ? money(price) : "Ask price"}</span>
                </div>
                <div className="p-6 [transform:translateZ(30px)]">
                  <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-blood">{p.kind}</div>
                  <h3 className="mt-2 font-serif text-4xl italic leading-none">
                    <Link href={`/shop/${p.id}`} className="transition-colors hover:text-blood">
                      {p.name}
                    </Link>
                  </h3>
                  {p.maker && (
                    <a href={p.maker.url} target="_blank" rel="noopener noreferrer" className="mt-2 block font-mono text-[11px] uppercase tracking-[0.2em] text-bone/80 hover:text-bone">
                      by {p.maker.name} ↗
                    </a>
                  )}
                  {p.variants && (
                    <div className="mt-4" role="radiogroup" aria-label={`${p.name} option`}>
                      <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-bone/80">{p.variantLabel ?? "Option"}</div>
                      <div className="flex flex-wrap gap-2">
                        {p.variants.map((o) => (
                          <button
                            key={o.id}
                            role="radio"
                            aria-checked={o.id === v?.id}
                            onClick={() => setSel((s) => ({ ...s, [p.id]: o.id }))}
                            className={`rounded-full border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.15em] transition-colors ${
                              o.id === v?.id ? "border-blood bg-blood/15 text-bone" : "border-bone/35 text-bone/85 hover:border-bone"
                            }`}
                          >
                            {o.label} · {money(o.price)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {p.desc && (
                    <details className="mt-4 group">
                      <summary className="cursor-pointer list-none font-mono text-[11px] uppercase tracking-[0.2em] text-bone/90 hover:text-bone">
                        Details <span className="inline-block transition-transform group-open:rotate-45">+</span>
                      </summary>
                      <div className="mt-3 space-y-4 text-sm leading-relaxed text-bone/90">
                        <p>{p.desc}</p>
                        {p.features && <ul className="list-disc space-y-1.5 pl-5">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>}
                        {p.specs && (
                          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-mono text-[11px]">
                            {p.specs.map(([k, v]) => (<Fragment key={k}><dt className="text-bone/80">{k}</dt><dd>{v}</dd></Fragment>))}
                          </dl>
                        )}
                        {p.inBox && (<div><div className="font-mono text-[11px] uppercase tracking-[0.2em] text-blood">In the box</div><ul className="mt-1 list-disc space-y-1 pl-5">{p.inBox.map((f) => <li key={f}>{f}</li>)}</ul></div>)}
                        {p.ships && <p className="text-ember">{p.ships}</p>}
                        {p.options && <p className="text-bone/95">{p.options}</p>}
                        {p.note && <p className="text-xs text-bone/80">{p.note}</p>}
                      </div>
                    </details>
                  )}
                  <Link href={`/shop/${p.id}`} className="mt-4 inline-block py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-bone/90 transition-colors hover:text-blood">
                    Full page <span aria-hidden>→</span>
                    <span className="sr-only"> for {p.name}</span>
                  </Link>
                  <div className="mt-5 flex items-center gap-3">
                    <Magnetic strength={0.2} className="flex-1">
                      <button
                        onClick={() => add(id, label)}
                        data-cursor="ADD"
                        className="w-full rounded-full bg-bone py-3 font-mono text-xs uppercase tracking-[0.18em] text-ink transition-colors hover:bg-blood"
                      >
                        {inCart ? `Add another (${inCart})` : "Add to cart"}
                      </button>
                    </Magnetic>
                    {inCart > 0 && (
                      <button
                        onClick={() => cartStore.setOpen(true)}
                        className="rounded-full border border-bone/35 px-4 py-3 font-mono text-xs uppercase tracking-[0.18em] text-bone hover:border-bone"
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
