import { currency } from "@/content/site";

/** Rupees the Indian way: ₹1,00,000. */
export const money = (n: number) => `${currency}${n.toLocaleString("en-IN")}`;
