"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { category, goesWith, priceNow } from "@/content/store";
import { cartLines, cartStore, money, orderMessage, reckon, sendViaInstagram, sendViaWhatsApp, TOAST_EVENT, useCart, useCartOpen } from "@/lib/cart";
import { useClaim } from "@/lib/deals";
import { getLenis } from "@/lib/lenis";
import { useNewYear } from "@/lib/season";
import CartDeals from "./store/CartDeals";
import { sceneState } from "./three/sceneState";

export default function CartDrawer() {
  const cart = useCart();
  const open = useCartOpen();
  const lines = cartLines(cart);
  const claim = useClaim();
  const party = useNewYear();
  const total = reckon(lines, claim, party);
  const quoted = lines.some((l) => l.from);
  const gadgets = lines.some((l) => l.cat === "gadgets" || (l.cat === "combos" && !l.from));
  const extra = goesWith(lines.map((l) => l.id));
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const wasOpen = useRef(false);
  useEffect(() => {
    const l = getLenis();
    if (open) l?.stop();
    else if (wasOpen.current) l?.start(); // don't start Lenis before the preloader does
    wasOpen.current = open;
    sceneState.covered = open && window.innerWidth < 640; // it fills a phone: nothing behind it needs drawing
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
          {lines.length === 0 && <p className="text-bone/90">Your cart is empty. Websites, ads, combos and gadgets all fit in here.</p>}
          {lines.map((l) => (
            <div key={l.id} className="flex gap-4">
              <div
                className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl"
                style={{ background: l.cat === "gadgets" ? "#fff" : `radial-gradient(circle, color-mix(in srgb, ${category(l.cat).colour} 40%, #120718), #0a0510 80%)` }}
              >
                <Image src={l.image} alt="" fill sizes="96px" unoptimized={l.cat !== "gadgets"} className="object-contain p-1" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="font-serif text-2xl italic leading-none">{l.name}</div>
                <div className="mt-1 font-mono text-[11px] uppercase tracking-[0.1em] text-ash">{l.parts.length ? l.parts.join(" + ") : l.kind}</div>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <div className="flex items-center gap-1 font-mono text-sm">
                    <button onClick={() => cartStore.setQty(l.id, l.qty - 1)} className="grid h-10 w-10 place-items-center" aria-label={`Remove one ${l.name}`}>
                      <span className="grid h-7 w-7 place-items-center rounded-full border border-bone/35">−</span>
                    </button>
                    {l.qty}
                    <button onClick={() => cartStore.setQty(l.id, l.qty + 1)} className="grid h-10 w-10 place-items-center" aria-label={`Add one ${l.name}`}>
                      <span className="grid h-7 w-7 place-items-center rounded-full border border-bone/35">+</span>
                    </button>
                  </div>
                  <span className="font-mono text-sm">
                    {l.from && "from "}
                    {money(l.price * l.qty)}
                  </span>
                </div>
              </div>
            </div>
          ))}
          {extra && (
            <div className="flex items-center gap-3 rounded-2xl border border-dashed p-3" style={{ borderColor: category(extra.cat).colour }}>
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg" style={{ background: extra.cat === "gadgets" ? "#fff" : `color-mix(in srgb, ${category(extra.cat).colour} 22%, #0a0510)` }}>
                <Image src={extra.image} alt="" fill sizes="56px" unoptimized={extra.cat !== "gadgets"} className="object-contain p-1" />
              </div>
              <div className="min-w-0 flex-1 text-sm leading-snug">
                <span className="text-bone/85">Goes well with it:</span>
                <span className="block font-medium">
                  {extra.name}, {extra.from && "from "}
                  {money(priceNow(extra, party))}
                </span>
              </div>
              <button
                onClick={() => cartStore.add(extra.id)}
                className="min-h-11 shrink-0 rounded-full px-4 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-ink"
                style={{ background: category(extra.cat).colour }}
              >
                + Add<span className="sr-only"> {extra.name}</span>
              </button>
            </div>
          )}
          {lines.length > 0 && <CartDeals r={total} />}
        </div>
        <div className="border-t border-bone/20 px-6 py-5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-ash">Total</span>
            <span className="text-right font-display text-4xl">
              {total.total < total.sum && <s className="mr-3 font-mono text-sm text-bone/70">{money(total.sum)}</s>}
              {total.from && <span className="mr-2 font-mono text-xs uppercase tracking-[0.1em] text-bone/85">from</span>}
              {money(total.total)}
            </span>
          </div>
          {(total.newYear > 0 || total.follow > 0 || total.off > 0 || total.ads) && (
            <p className="mt-1 text-right text-xs leading-snug text-ember">
              {[total.newYear > 0 && `−${money(total.newYear)} New Year`, total.follow > 0 && `−${money(total.follow)} Instagram`, total.off > 0 && `−${money(total.off)} first order`, total.ads && "+ free ads"].filter(Boolean).join(" · ")}
            </p>
          )}
          {quoted && <p className="mt-2 text-xs leading-snug text-bone/90">Websites and ads: you get a fixed written quote first. 50% starts the work, 50% before launch.</p>}
          {gadgets && <p className="mt-2 text-xs leading-snug text-bone/90">Gadgets: availability and delivery time are confirmed in the chat. Free to cancel until dispatch.</p>}
          <button
            disabled={!lines.length}
            onClick={() => sendViaWhatsApp(orderMessage(lines, claim, party))}
            className="btn-glow mt-4 w-full rounded-full bg-blood py-4 font-mono text-xs font-medium uppercase tracking-[0.2em] text-ink disabled:opacity-40"
          >
            Checkout on WhatsApp ↗
          </button>
          <button
            disabled={!lines.length}
            onClick={() => sendViaInstagram(orderMessage(lines, claim, party))}
            className="mt-3 w-full rounded-full border border-bone/35 py-3.5 font-mono text-[11px] uppercase tracking-[0.2em] text-bone/95 transition-colors hover:border-blood hover:text-bone disabled:opacity-40"
          >
            Or via Instagram DM ↗
          </button>
          <p className="mt-3 text-center text-xs text-bone/80">Your order is sent as a message. Nothing is charged until we agree.</p>
        </div>
      </aside>

      <div
        role="status"
        className={`fixed bottom-24 left-1/2 z-[95] w-max max-w-[86vw] md:bottom-6 -translate-x-1/2 rounded-full border border-bone/30 bg-ink-2/90 px-5 py-3 font-mono text-xs uppercase tracking-[0.15em] text-bone shadow-2xl backdrop-blur-md transition-all duration-500 ${
          toastMsg ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"
        }`}
      >
        <span className="mr-2 text-blood">●</span>
        {toastMsg}
      </div>
    </>
  );
}
