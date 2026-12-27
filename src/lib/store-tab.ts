"use client";

import { useSyncExternalStore } from "react";
import type { Category } from "@/content/store";

/** Which part of the store's shelf is open. The coloured buttons at the top of the page set it from anywhere. */
export type Tab = Category | "all";
let tab: Tab = "all";
const listeners = new Set<() => void>();

export function pickTab(next: Tab) {
  tab = next;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useTab = () =>
  useSyncExternalStore(
    subscribe,
    () => tab,
    () => "all" as Tab,
  );
