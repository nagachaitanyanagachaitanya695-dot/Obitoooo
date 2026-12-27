import { money } from "@/lib/cart-text";
import { site } from "./site";

/**
 * THE OFFERS. Change the numbers here: the cart, the store, the questions, the terms and the texts for
 * search engines all follow.
 */
export const deals = {
  /** Percent off for people who follow on Instagram. */
  follow: 10,
  /** First order: free ads for so many days, or `off` rupees off instead, on orders from `from` rupees. */
  first: { days: "7 to 14 days", off: 2000, from: 5000 },
  /**
   * Do the offers count for gadgets too? They are bought from their makers first, and on some of them
   * 10% is more than they earn. That is why this is false.
   */
  gadgets: false,
};

const what = deals.gadgets ? "everything in the store" : "websites, ads, and combos with them";

/** The same offers in words, for every place that explains them. */
export const dealText = {
  what,
  follow: `Follow @${site.handle} on Instagram and get ${deals.follow}% off ${what}.`,
  first: `On your first order you get free ads for ${deals.first.days}. If you don't need them, take ${money(deals.first.off)} off instead, on orders from ${money(deals.first.from)}.`,
  both: `You can use both offers together.${deals.gadgets ? "" : " Gadgets keep their price."}`,
  ads: `${site.brand} advertises what you bought, for example your new website. How many days, where and in which form is agreed with you on WhatsApp before it starts.`,
  check: "They are checked and confirmed in the chat.",
};
