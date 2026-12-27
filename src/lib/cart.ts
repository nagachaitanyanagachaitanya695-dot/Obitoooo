"use client";

import { useSyncExternalStore } from "react";
import { deals } from "@/content/deals";
import { products, site } from "@/content/site";
import { category, offer, type Category } from "@/content/store";
import { money } from "./cart-text";
import type { Claim } from "./deals";

/** Tiny cart store (localStorage-backed) shared by the Shop, the Nav badge and the cart drawer. */
type Cart = Record<string, number>;
const KEY = "knc-cart";
let cart: Cart = {};
let open = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  try {
    cart = JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    cart = {};
  }
}
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(cart));
  } catch {}
};

export const cartStore = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  add(id: string) {
    cart = { ...cart, [id]: (cart[id] ?? 0) + 1 };
    save();
    emit();
  },
  setQty(id: string, q: number) {
    const next = { ...cart };
    if (q <= 0) delete next[id];
    else next[id] = q;
    cart = next;
    save();
    emit();
  },
  clear() {
    cart = {};
    save();
    emit();
  },
  setOpen(v: boolean) {
    open = v;
    emit();
  },
};

const EMPTY: Cart = {};
export const useCart = () => useSyncExternalStore(cartStore.subscribe, () => cart, () => EMPTY);
export const isCartOpen = () => open;
export const useCartOpen = () => useSyncExternalStore(cartStore.subscribe, () => open, () => false);

export { money };

/** One row of the cart, whatever it is. */
export type Line = {
  id: string;
  name: string;
  kind: string;
  price: number;
  /** The price is where it starts: the final one comes in a written quote. */
  from: boolean;
  image: string;
  cat: Category;
  parts: string[];
  qty: number;
  /** The offers count for it. */
  deal: boolean;
};

/** Cart ids are "productId", "productId:variantId", or the id of a website, ad or combo from the store. */
export const cartId = (productId: string, variantId?: string) => (variantId ? `${productId}:${variantId}` : productId);

export function cartLines(c: Cart): Line[] {
  return Object.entries(c)
    .map(([id, qty]): Line | null => {
      const [pid, vid] = id.split(":");
      const p = products.find((x) => x.id === pid);
      if (p) {
        const v = vid ? p.variants?.find((x) => x.id === vid) : undefined;
        if (vid && !v) return null;
        return { id, name: v ? `${p.name} (${v.label})` : p.name, kind: p.kind, price: v?.price ?? p.price, from: false, image: p.image, cat: "gadgets", parts: [], qty, deal: deals.gadgets };
      }
      const o = offer(id);
      if (!o) return null;
      return { id, name: o.name, kind: o.items ? category(o.cat).one : `${category(o.cat).one}${o.time ? ` · ${o.time}` : ""}`, price: o.price, from: o.from, image: o.image, cat: o.cat, parts: o.items ? o.points : [], qty, deal: o.deal };
    })
    .filter((l) => l !== null);
}

/** What the cart adds up to, and if that is a price or where it starts. */
export const cartTotal = (lines: Line[]) => ({ sum: lines.reduce((n, l) => n + l.price * l.qty, 0), from: lines.some((l) => l.from) });

/** What a cart costs with the offers that were picked, and with the New Year offer if it is on. */
export function reckon(lines: Line[], c: Claim, party: boolean) {
  const { sum, from } = cartTotal(lines);
  /** The part of the cart the offers count for. */
  const base = lines.reduce((n, l) => n + (l.deal ? l.price * l.qty : 0), 0);
  const big = base >= deals.first.from;
  const newYear = party ? Math.round((base * deals.newYear.percent) / 100) : 0;
  const follow = c.follow ? Math.round((base * deals.follow) / 100) : 0;
  const off = c.gift === "off" && big ? deals.first.off : 0;
  return { sum, from, base, big, newYear, follow, off, ads: c.gift === "ads" && base > 0, total: sum - newYear - follow - off };
}

/** The order as a message, ready to send. */
export function orderMessage(lines: Line[], claim: Claim, party: boolean) {
  const r = reckon(lines, claim, party);
  const name = claim.name.trim().replace(/^@+/, "");
  const picked = [
    r.newYear && `• New Year ${deals.newYear.year}, ${deals.newYear.percent}% off: −${money(r.newYear)}`,
    r.follow && `• ${deals.follow}% off, I follow @${site.handle}${name ? ` (I am @${name})` : ""}: −${money(r.follow)}`,
    r.off && `• First order, ${money(r.off)} off`,
    r.ads && `• First order, free ads for ${deals.first.days}`,
  ].filter(Boolean);
  return [
    `Hi ${site.name}! I'd like to buy:`,
    ...lines.map((l) => `• ${l.name}${l.parts.length ? ` (${l.parts.join(" + ")})` : l.cat === "gadgets" ? ` (${l.kind})` : ""} × ${l.qty} — ${l.from ? "from " : ""}${money(l.price * l.qty)}`),
    ...(picked.length ? ["Offers:", ...picked] : []),
    `Total: ${r.from ? "from " : ""}${money(r.total)}`,
  ].join("\n");
}

export const TOAST_EVENT = "knc:toast";
export const toast = (msg: string) => window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: msg }));

/**
 * The site has no backend: orders & bookings are sent as an Instagram DM.
 * Instagram can't prefill a DM, so we copy the message to the clipboard and open the chat.
 */
export async function sendViaInstagram(message: string) {
  let copied = false;
  try {
    await navigator.clipboard.writeText(message);
    copied = true;
  } catch {}
  window.open(site.instagramDM, "_blank", "noopener");
  toast(copied ? "Message copied — paste it in the DM to send" : "Opening Instagram — tell me what you'd like");
  return copied;
}

/** WhatsApp can prefill a message, so orders & bookings open the chat with everything written. */
export function sendViaWhatsApp(message: string) {
  window.open(`${site.whatsapp}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
  toast("Opening WhatsApp — just hit send");
}
