"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { cartStore, isCartOpen, TOAST_EVENT } from "@/lib/cart";
import { CONTACT_EVENT } from "@/lib/contact";
import { whenIdle } from "@/lib/idle";

const Drawers = dynamic(() => import("./Drawers"), { ssr: false });

/**
 * The cart and contact panels are closed when a page opens, so their code loads after everything
 * else, or right away if someone asks for them. Anything asked for meanwhile is replayed.
 */
export default function LateDrawers() {
  const [on, setOn] = useState(false);
  const missed = useRef<Event[]>([]);
  const stop = useRef(() => {});

  useEffect(() => {
    const catchUp = (e: Event) => {
      missed.current.push(e);
      setOn(true);
    };
    window.addEventListener(CONTACT_EVENT, catchUp);
    window.addEventListener(TOAST_EVENT, catchUp);
    const unsubscribe = cartStore.subscribe(() => isCartOpen() && setOn(true));
    const cancel = whenIdle(() => setOn(true));
    stop.current = () => {
      window.removeEventListener(CONTACT_EVENT, catchUp);
      window.removeEventListener(TOAST_EVENT, catchUp);
      unsubscribe();
      cancel();
    };
    return () => stop.current();
  }, []);

  const ready = useCallback(() => {
    stop.current();
    missed.current.splice(0).forEach((e) => window.dispatchEvent(new CustomEvent(e.type, { detail: (e as CustomEvent).detail })));
  }, []);

  return on ? <Drawers onReady={ready} /> : null;
}
