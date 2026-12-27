import { money } from "@/lib/cart-text";
import { site } from "./site";

/**
 * THE OFFERS. Change the numbers here: the cart, the store, the questions, the terms and the texts for
 * search engines all follow.
 */
export const deals = {
  /**
   * New Year: percent off for everybody, who don't have to do anything for it, up to the end of the day
   * `until` in India. Then the prices, the pictures and the banner go back to normal by themselves.
   * `percent: 0` ends it at once.
   */
  newYear: { percent: 10, year: 2027, until: "2027-01-15" },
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

const newYearEnds = Date.parse(`${deals.newYear.until}T23:59:59+05:30`);
/** Is it still New Year? */
export const newYearOn = (now = Date.now()) => deals.newYear.percent > 0 && now <= newYearEnds;
/** Milliseconds until the New Year offer is over. */
export const newYearLeft = (now = Date.now()) => newYearEnds - now;
const day = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "Asia/Kolkata", ...o }).format(newYearEnds);

/** The same offers in words, for every place that explains them. */
export const dealText = {
  what,
  /** The last day: "15 January". */
  until: day({}),
  /** Names its last day, so it stays true after it. */
  newYear: deals.newYear.percent > 0 ? `New Year offer: everybody gets ${deals.newYear.percent}% off ${what}, on orders sent until ${day({ year: "numeric" })}. The cart takes it off by itself.` : "",
  follow: `Follow @${site.handle} on Instagram and get ${deals.follow}% off ${what}.`,
  first: `On your first order you get free ads for ${deals.first.days}. If you don't need them, take ${money(deals.first.off)} off instead, on orders from ${money(deals.first.from)}.`,
  both: `You can use ${deals.newYear.percent > 0 ? "all" : "both"} offers together.${deals.gadgets ? "" : " Gadgets keep their price."}`,
  ads: `${site.brand} advertises what you bought, for example your new website. How many days, where and in which form is agreed with you on WhatsApp before it starts.`,
  check: "They are checked and confirmed in the chat.",
};

/** Every offer that counts now, as sentences. */
export const allDeals = [dealText.newYear, dealText.follow, dealText.first].filter(Boolean);
