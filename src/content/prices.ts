import { money } from "@/lib/cart-text";
import { adServices, packages, storeFrom } from "./site";

/** Every starting price as text, for the sentences that name one. The numbers themselves stand in site.ts. */
const texts = (list: { id: string; from: number }[]) => Object.fromEntries(list.map((p) => [p.id, money(p.from)])) as Record<string, string>;
export const web = { ...texts(packages), store: money(storeFrom) } as Record<"launch" | "studio" | "legendary" | "store", string>;
export const ad = texts(adServices) as Record<"reel" | "product" | "launch" | "banner", string>;
