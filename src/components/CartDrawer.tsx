"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { cartLines, cartStore, money, sendViaInstagram, sendViaWhatsApp, TOAST_EVENT, useCart, useCartOpen } from "@/lib/cart";
import { getLenis } from "@/lib/lenis";
import ProductBox from "./ProductBox";

export default function CartDrawer() {
  const cart = useCart();
  const open = useCartOpen();
  const lines = cartLines(cart);
  const total = lines.reduce((n, l) => n + l.product.price * l.qty, 0);
  const hasAsk = lines.some((l) => !l.product.price);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const wasOpen = useRef(false);
  useEffect(() => {
    const l = getLenis();
    if (open) l?.stop();
    else if (wasOpen.current) l?.start(); // don't start Lenis before the preloader does
    wasOpen.current = open;
    const key = (e: KeyboardEvent) => e.key === "Escape" && cartStore.setOpen(false);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const on = (e: Event) => {
      setToastMsg((e as CustomEvent<string>).detail);
      clearTimeout(t);
      t = setTimeout(() => setToastMsg(null), 3200);
    };
    window.addEventListener(TOAST_EVENT, on);
    return () => {
      window.removeEventListener(TOAST_EVENT, on);
      clearTimeout(t);
    };
  }, []);

  const orderMessage = () =>
    [
      `Hi ${site.name}! I'd like to buy:`,
      ...lines.map((l) => `• ${l.product.name} (${l.product.kind}) × ${l.qty} — ${l.product.price ? money(l.product.price * l.qty) : "price on request, please confirm"}`),
      `Total${hasAsk ? " (priced items only)" : ""}: ${money(total)}`,
    ].join("\n");

  return (
    <>
      <div
        onClick={() => cartStore.setOpen(false)}
        className={`fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm transition-opacity duration-500 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <aside
        className={`fixed inset-y-0 right-0 z-[90] flex w-full max-w-md flex-col border-l border-bone/20 bg-ink-2/95 backdrop-blur-xl transition-transform duration-700 [transition-timing-function:cubic-bezier(.7,0,.2,1)] ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        aria-hidden={!open}
        inert={!open}
        aria-label="Cart"
      >
        <div className="flex items-center justify-between border-b border-bone/20 px-6 py-5">
          <div className="font-display text-3xl uppercase">Cart</div>
          <button onClick={() => cartStore.setOpen(false)} className="font-mono text-xs uppercase tracking-[0.2em] text-bone/85 hover:text-bone">
            Close ✕
          </button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-6" data-lenis-prevent>
          {lines.length === 0 && <p className="text-bone/80">Your cart is empty. The store is waiting.</p>}
          {lines.map(({ product: p, qty }) => (
            <div key={p.id} className="flex gap-4">
              <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-[radial-gradient(circle,#2a0509,#010001_75%)]">
                <ProductBox p={p} interactive={false} size={34} />
              </div>
              <div className="flex flex-1 flex-col">
                <div className="font-serif text-2xl italic leading-none">{p.name}</div>
                <div className="mt-1 font-mono text-[11px] uppercase tracking-[0.15em] text-ash">{p.kind}</div>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <div className="flex items-center gap-3 font-mono text-sm">
                    <button onClick={() => cartStore.setQty(p.id, qty - 1)} className="h-7 w-7 rounded-full border border-bone/35 hover:border-bone" aria-label={`Remove one ${p.name}`}>−</button>
                    {qty}
                    <button onClick={() => cartStore.setQty(p.id, qty + 1)} className="h-7 w-7 rounded-full border border-bone/35 hover:border-bone" aria-label={`Add one ${p.name}`}>+</button>
                  </div>
                  <span className="font-mono text-sm">{p.price ? money(p.price * qty) : "Ask price"}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-bone/20 px-6 py-6">
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-ash">Total</span>
            <span className="font-display text-4xl">{money(total)}</span>
          </div>
          {hasAsk && <p className="mt-2 text-xs text-bone/80">Items marked “Ask price” aren’t in the total. I’ll confirm their price on WhatsApp.</p>}
          <button
            disabled={!lines.length}
            onClick={() => sendViaWhatsApp(orderMessage())}
            className="btn-glow mt-5 w-full rounded-full bg-blood py-4 font-mono text-xs font-medium uppercase tracking-[0.2em] text-ink disabled:opacity-40"
          >
            Checkout on WhatsApp ↗
          </button>
          <button
            disabled={!lines.length}
            onClick={() => sendViaInstagram(orderMessage())}
            className="mt-3 w-full rounded-full border border-bone/35 py-3.5 font-mono text-[11px] uppercase tracking-[0.2em] text-bone/95 transition-colors hover:border-blood hover:text-bone disabled:opacity-40"
          >
            Or via Instagram DM ↗
          </button>
          <p className="mt-3 text-center text-xs text-bone/80">Your order is sent as a message. I&apos;ll reply with payment details.</p>
        </div>
      </aside>

      <div
        role="status"
        className={`fixed bottom-6 left-1/2 z-[95] -translate-x-1/2 rounded-full border border-bone/30 bg-ink-2/90 px-5 py-3 font-mono text-xs uppercase tracking-[0.15em] text-bone shadow-2xl backdrop-blur-md transition-all duration-500 ${
          toastMsg ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"
        }`}
      >
        <span className="mr-2 text-blood">●</span>
        {toastMsg}
      </div>
    </>
  );
}
