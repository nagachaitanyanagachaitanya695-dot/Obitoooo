"use client";

import Image from "next/image";
import Link from "next/link";
import { deals } from "@/content/deals";
import { bestPrice, category, comboSaving, partsPrice, type Offer } from "@/content/store";
import { cartStore, money, toast, useCart } from "@/lib/cart";

/** One thing to buy: picture, name, price, and two buttons. Everything on the shelf looks and works the same. */
export default function OfferCard({ o, eager = false }: { o: Offer; eager?: boolean }) {
  const cart = useCart();
  const c = category(o.cat);
  const choose = !!o.product?.variants; // versions are picked on the product's own page
  const add = (open: boolean) => {
    cartStore.add(o.id);
    if (open) cartStore.setOpen(true);
    else toast(`${o.name} added to cart`);
  };
  const photo = o.cat === "gadgets";
  return (
    <article
      className="group relative flex h-full flex-col overflow-hidden rounded-[1.6rem] border bg-[rgb(10_6_16/0.86)] transition-[transform,border-color] duration-500 hover:-translate-y-1.5"
      style={{ borderColor: `color-mix(in srgb, ${c.colour} 38%, transparent)` }}
    >
      <div className="relative aspect-[5/4] overflow-hidden" style={{ background: photo ? "#fff" : `radial-gradient(75% 75% at 50% 42%, color-mix(in srgb, ${c.colour} 46%, #120718), #0a0510 78%)` }}>
        <Image
          src={o.image}
          alt=""
          fill
          unoptimized={!photo} // these are already as small as they can be
          loading={eager ? "eager" : "lazy"}
          sizes="(min-width: 1280px) 22vw, (min-width: 768px) 31vw, 74vw"
          className={`${photo ? "object-contain p-3" : "object-contain"} transition-transform duration-700 group-hover:scale-[1.05]`}
        />
        <span className="absolute left-3 top-3 rounded-full px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink [text-shadow:none]" style={{ background: c.colour }}>
          {o.badge ?? c.one}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="font-serif text-[1.7rem] italic leading-none">
          <Link href={o.href} className="after:absolute after:inset-x-0 after:top-0 after:aspect-[5/4]">
            {o.name}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-snug text-bone/90">{o.line}</p>
        {o.points.length > 0 && (
          <ul className="mt-3 space-y-1 text-[13px] leading-snug text-bone/95">
            {o.points.slice(0, 4).map((p) => (
              <li key={p} className="flex gap-2">
                <span aria-hidden style={{ color: c.colour }}>
                  {o.items ? "+" : "✓"}
                </span>
                {p}
              </li>
            ))}
          </ul>
        )}
        {o.product?.ships && <p className="mt-2 text-xs leading-snug text-ember">{o.product.ships}</p>}
        <div className="mt-auto flex items-baseline justify-between gap-3 pt-4">
          <span className="font-display text-[1.65rem] leading-none">
            {o.from && <span className="mr-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-bone/85">from</span>}
            {money(o.price)}
            {!!o.items && comboSaving > 0 && <s className="ml-2 font-mono text-xs text-bone/70">{money(partsPrice(o))}</s>}
          </span>
          {o.time && <span className="text-right font-mono text-[11px] leading-tight text-bone/85">{o.time}</span>}
        </div>
        {o.deal && (
          <p className="mt-2 text-[13px] font-medium leading-snug" style={{ color: c.colour }}>
            {money(bestPrice(o))} {o.price >= deals.first.from ? "with both offers" : "for Instagram followers"}
          </p>
        )}
        <div className="mt-4 flex gap-2">
          {choose ? (
            <Link
              href={o.href}
              className="flex min-h-11 flex-1 items-center justify-center rounded-full font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ink transition-[filter] [text-shadow:none] hover:brightness-110"
              style={{ background: c.colour }}
            >
              Choose version
            </Link>
          ) : (
            <>
              <button
                onClick={() => add(false)}
                className="min-h-11 flex-1 whitespace-nowrap rounded-full border border-bone/40 px-3 font-mono text-[11px] uppercase tracking-[0.12em] text-bone transition-colors hover:border-bone"
              >
                {cart[o.id] ? `In cart (${cart[o.id]})` : "Add"}
                <span className="sr-only">: {o.name}</span>
              </button>
              <button
                onClick={() => add(true)}
                className="min-h-11 flex-1 whitespace-nowrap rounded-full px-3 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ink transition-[filter] [text-shadow:none] hover:brightness-110"
                style={{ background: c.colour }}
              >
                Buy now
                <span className="sr-only">: {o.name}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
