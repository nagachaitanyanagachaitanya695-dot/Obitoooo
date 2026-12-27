"use client";

import { useState } from "react";
import type { Product } from "@/content/site";
import { cartId, cartStore, money, toast, useCart } from "@/lib/cart";

/** Price, options and the cart button on a product's own page. */
export default function BuyBox({ p }: { p: Product }) {
  const [pick, setPick] = useState(p.variants?.[0]?.id);
  const cart = useCart();
  const v = p.variants?.find((x) => x.id === pick);
  const id = cartId(p.id, v?.id);
  const inCart = cart[id] ?? 0;
  return (
    <div className="glass rounded-3xl p-6 sm:p-7">
      <div className="font-display text-[clamp(2.6rem,6vw,4rem)] leading-none">{money(v?.price ?? p.price)}</div>
      {p.variants && (
        <div className="mt-5" role="radiogroup" aria-label={`${p.name} option`}>
          <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-bone/85">{p.variantLabel ?? "Option"}</div>
          <div className="flex flex-wrap gap-2">
            {p.variants.map((o) => (
              <button
                key={o.id}
                role="radio"
                aria-checked={o.id === pick}
                onClick={() => setPick(o.id)}
                className={`min-h-11 rounded-full border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.15em] transition-colors ${
                  o.id === pick ? "border-blood bg-blood/15 text-bone" : "border-bone/35 text-bone/85 hover:border-bone"
                }`}
              >
                {o.label} · {money(o.price)}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          onClick={() => {
            cartStore.add(id);
            toast(`${v ? `${p.name} (${v.label})` : p.name} added to cart`);
          }}
          data-cursor="ADD"
          className="min-h-12 flex-1 rounded-full bg-bone px-6 py-3 font-mono text-xs uppercase tracking-[0.18em] text-ink transition-colors hover:bg-blood"
        >
          {inCart ? `Add another (${inCart})` : "Add to cart"}
        </button>
        {inCart > 0 && (
          <button
            onClick={() => cartStore.setOpen(true)}
            className="min-h-12 rounded-full border border-bone/35 px-6 py-3 font-mono text-xs uppercase tracking-[0.18em] text-bone transition-colors hover:border-bone"
          >
            Open cart
          </button>
        )}
      </div>
    </div>
  );
}
