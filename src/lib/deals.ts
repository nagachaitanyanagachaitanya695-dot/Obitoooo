"use client";

import { useSyncExternalStore } from "react";

/** Which offers somebody has picked. They stay picked until they are taken off again. */
export type Claim = { follow: boolean; name: string; gift: "" | "ads" | "off" };
const NONE: Claim = { follow: false, name: "", gift: "" };
const KEY = "knc-offers";
let claim = NONE;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  try {
    claim = { ...NONE, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {}
}

export function pickDeal(next: Partial<Claim>) {
  claim = { ...claim, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(claim));
  } catch {}
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useClaim = () =>
  useSyncExternalStore(
    subscribe,
    () => claim,
    () => NONE,
  );
