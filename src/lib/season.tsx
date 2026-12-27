"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import { newYearLeft, newYearOn } from "@/content/deals";

const Served = createContext(false);

/** Tells the browser how the server drew the page, so that its first picture is the same one. */
export function Season({ on, children }: { on: boolean; children: ReactNode }) {
  return <Served value={on}>{children}</Served>;
}

const subscribe = (tell: () => void) => {
  const left = newYearLeft() + 1000;
  if (left < 0 || left > 2 ** 31 - 1) return () => {};
  const t = setTimeout(tell, left); // it can end while somebody is looking
  return () => clearTimeout(t);
};

/** Is the New Year offer on? By the visitor's own clock, also when the page itself was made a while ago. */
export function useNewYear() {
  const served = useContext(Served);
  return useSyncExternalStore(subscribe, () => newYearOn(), () => served);
}
