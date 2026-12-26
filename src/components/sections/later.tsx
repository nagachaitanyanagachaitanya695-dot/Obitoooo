"use client";

import dynamic from "next/dynamic";
import { Suspense, useEffect, type ComponentProps } from "react";
import { awake, whenNeeded } from "@/lib/when-needed";

/**
 * Code splitting for everything below the first screens. The HTML is there from the start (good for
 * search engines and first paint); the JavaScript of each section arrives and starts separately.
 */
const ShopImpl = dynamic(() => whenNeeded("shop").then(() => import("./Shop")));
const AdsImpl = dynamic(() => whenNeeded("ads").then(() => import("./Ads")));
const PricingImpl = dynamic(() => whenNeeded("pricing").then(() => import("./Pricing")));
const BookingImpl = dynamic(() => whenNeeded("book").then(() => import("./Booking")));
const FaqImpl = dynamic(() => whenNeeded("faq").then(() => import("./Faq")));
const TerminalImpl = dynamic(() => whenNeeded("terminal").then(() => import("./Terminal")));

function Awake({ id }: { id: string }) {
  useEffect(() => awake(id), [id]);
  return null;
}

export const Shop = () => <Suspense><ShopImpl /><Awake id="shop" /></Suspense>;
export const Ads = () => <Suspense><AdsImpl /><Awake id="ads" /></Suspense>;
export const Pricing = () => <Suspense><PricingImpl /><Awake id="pricing" /></Suspense>;
export const Booking = (p: ComponentProps<typeof BookingImpl>) => <Suspense><BookingImpl {...p} /><Awake id="book" /></Suspense>;
export const Faq = () => <Suspense><FaqImpl /><Awake id="faq" /></Suspense>;
export const Terminal = () => <Suspense><TerminalImpl /><Awake id="terminal" /></Suspense>;
