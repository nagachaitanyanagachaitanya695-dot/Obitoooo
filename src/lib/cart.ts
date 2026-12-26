"use client";

import { useSyncExternalStore } from "react";
import { currency, products, site } from "@/content/site";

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

export const money = (n: number) => `${currency}${n.toLocaleString("en-IN")}`;

/** Cart ids are "productId" or "productId:variantId"; a variant line carries its own label and price. */
export const cartId = (productId: string, variantId?: string) => (variantId ? `${productId}:${variantId}` : productId);

export function cartLines(c: Cart) {
  return Object.entries(c)
    .map(([id, qty]) => {
      const [pid, vid] = id.split(":");
      const base = products.find((p) => p.id === pid);
      if (!base) return null;
      const v = vid ? base.variants?.find((x) => x.id === vid) : undefined;
      if (vid && !v) return null;
      const product = v ? { ...base, id, name: `${base.name} (${v.label})`, price: v.price } : base;
      return { product, qty };
    })
    .filter((l): l is NonNullable<typeof l> => l !== null);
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
