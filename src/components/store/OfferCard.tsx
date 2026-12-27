"use client";

import Image from "next/image";
import Link from "next/link";
import { deals } from "@/content/deals";
import { bestPrice, category, comboSaving, partsPrice, priceNow, type Offer } from "@/content/store";
import { cartStore, money, toast, useCart } from "@/lib/cart";
import { useNewYear } from "@/lib/season";

/** One thing to buy: picture, name, price, and two buttons. Everything on the shelf looks and works the same. `small`: two of them fit next to each other on a phone. */
export default function OfferCard({ o, eager = false, small = false }: { o: Offer; eager?: boolean; small?: boolean }) {
  const cart = useCart();
  const c = category(o.cat);
  const choose = !!o.product?.variants; // versions are picked on the product's own page
  const add = (open: boolean) => {
    cartStore.add(o.id);
    if (open) cartStore.setOpen(true);
    else toast(`${o.name} added to cart`);
  };
  const photo = o.cat === "gadgets";
  const party = useNewYear();
  const price = priceNow(o, party);
  // what it cost before: New Year, or the parts of a combo one by one
  const before = price < o.price ? o.price : o.items && comboSaving > 0 ? partsPrice(o) : 0;
  const label = "font-mono text-[11px] uppercase tracking-[0.1em] text-bone/85";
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
          sizes={`(min-width: 1280px) 22vw, (min-width: 768px) 31vw, ${small ? "46vw" : "90vw"}`}
          className={`${photo ? "object-contain p-3" : "object-contain"} transition-transform duration-700 group-hover:scale-[1.05]`}
        />
        <span className={`absolute rounded-full font-mono text-[10px] ${small ? "left-2 top-2 px-2 py-0.5 md:left-3 md:top-3 md:px-2.5 md:py-1" : "left-3 top-3 px-2.5 py-1"} font-medium uppercase tracking-[0.1em] text-ink [text-shadow:none]`} style={{ background: c.colour }}>
          {o.badge ?? c.one}
        </span>
      </div>
      <div className={`flex flex-1 flex-col ${small ? "p-3 md:p-5" : "p-4 sm:p-5"}`}>
        <h3 className={`font-serif italic leading-none ${small ? "text-[1.35rem] md:text-[1.7rem]" : "text-[1.7rem]"}`}>
          <Link href={o.href} className="after:absolute after:inset-x-0 after:top-0 after:aspect-[5/4]">
            {o.name}
          </Link>
        </h3>
        <p className={`mt-2 line-clamp-2 leading-snug text-bone/90 ${small ? "text-xs md:text-sm" : "text-sm"}`}>{o.line}</p>
        {o.points.length > 0 && (
          <ul className={`mt-3 space-y-1 text-[13px] leading-snug text-bone/95 ${small ? "hidden md:block" : ""}`}>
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
        <div className={`mt-auto flex items-baseline justify-between gap-3 ${small ? "pt-3 md:pt-4" : "pt-4"}`}>
          <span className={`font-display leading-none ${small ? "text-2xl md:text-[1.65rem]" : "text-[1.65rem]"}`}>
            {before > 0 ? (
              <span className={`mb-1 block ${label}`}>
                {o.from && "from "}
                <s className="text-bone/70">{money(before)}</s>
                <span className="sr-only">, now</span>
              </span>
            ) : (
              o.from && <span className={`mr-1 ${label}`}>from</span>
            )}
            {money(price)}
          </span>
          {o.time && <span className={`text-right font-mono text-[11px] leading-tight text-bone/85 ${small ? "hidden md:block" : ""}`}>{o.time}</span>}
        </div>
        {o.deal && (
          <p className={`mt-1.5 font-medium leading-snug ${small ? "text-xs md:text-[13px]" : "text-[13px]"}`} style={{ color: c.colour }}>
            {money(bestPrice(o, party))} {o.price >= deals.first.from ? (party ? "with all offers" : small ? "with offers" : "with both offers") : small ? "for followers" : "for Instagram followers"}
          </p>
        )}
        <div className={`flex gap-2 ${small ? "mt-3 md:mt-4" : "mt-4"}`}>
          {choose ? (
            <Link
              href={o.href}
              className="flex min-h-11 flex-1 items-center justify-center rounded-full px-2 text-center font-mono text-[11px] font-medium uppercase leading-tight tracking-[0.06em] sm:tracking-[0.12em] text-ink transition-[filter] [text-shadow:none] hover:brightness-110"
              style={{ background: c.colour }}
            >
              Choose version
            </Link>
          ) : (
            <>
              <button
                onClick={() => add(false)}
                className={`min-h-11 whitespace-nowrap rounded-full border border-bone/40 font-mono text-[11px] uppercase tracking-[0.12em] text-bone transition-colors hover:border-bone ${small ? "order-2 w-11 shrink-0 md:order-none md:w-auto md:flex-1 md:px-3" : "flex-1 px-3"}`}
              >
                {small && (
                  <span aria-hidden className="text-lg leading-none md:hidden">
                    {cart[o.id] ?? "+"}
                  </span>
                )}
                <span className={small ? "sr-only md:not-sr-only" : ""}>{cart[o.id] ? `In cart (${cart[o.id]})` : "Add"}</span>
                <span className="sr-only">: {o.name}</span>
              </button>
              <button
                onClick={() => add(true)}
                className="min-h-11 flex-1 whitespace-nowrap rounded-full px-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink transition-[filter] sm:px-3 sm:tracking-[0.12em] [text-shadow:none] hover:brightness-110"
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
