"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cartLines, cartStore, money, reckon, useCart, useCartOpen } from "@/lib/cart";
import { useClaim } from "@/lib/deals";
import { useNewYear } from "@/lib/season";

/** On phones the cart stays within reach of the thumb, as soon as something is in it. */
export default function CartBar() {
  const cart = useCart();
  const open = useCartOpen();
  const home = usePathname() === "/";
  const [past, setPast] = useState(false);
  useEffect(() => {
    // not over the first screen: its own buttons stand there
    const on = () => setPast(window.scrollY > window.innerHeight * 0.55);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const lines = cartLines(cart);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const total = reckon(lines, useClaim(), useNewYear());
  const show = count > 0 && !open && (past || !home);
  return (
    <div className={`fixed inset-x-3 bottom-3 z-[45] transition-[transform,opacity] duration-500 md:hidden ${show ? "" : "pointer-events-none translate-y-24 opacity-0"}`} inert={!show}>
      <button
        onClick={() => cartStore.setOpen(true)}
        className="flex min-h-14 w-full items-center justify-between rounded-2xl bg-ember px-5 text-ink shadow-[0_10px_40px_rgb(0_0_0/0.6)]"
      >
        <span className="font-mono text-xs font-medium uppercase tracking-[0.12em]">
          View cart · {count} {count === 1 ? "item" : "items"}
        </span>
        <span className="font-display text-xl">
          {total.from ? "from " : ""}
          {money(total.total)}
        </span>
      </button>
    </div>
  );
}
