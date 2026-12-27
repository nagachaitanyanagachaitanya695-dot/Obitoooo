import { deals } from "./deals";
import { adServices, packages, products, storeFrom, type Product } from "./site";

/** The four things people can buy, each with a colour of its own everywhere on the site. */
export type Category = "websites" | "ads" | "combos" | "gadgets";
export const categories: { id: Category; label: string; one: string; colour: string; hue: number; line: string }[] = [
  { id: "websites", label: "Websites", one: "Website", colour: "#45adff", hue: 208, line: "Designed and coded by hand, ready in 1 to 8 weeks" },
  { id: "ads", label: "Ads", one: "Video ad", colour: "#ff62a8", hue: 334, line: "Reels, 3D product ads, trailers and banners" },
  { id: "combos", label: "Combos", one: "Combo", colour: "#ffc22e", hue: 43, line: "Things that belong together, in one order" },
  { id: "gadgets", label: "Gadgets", one: "Gadget", colour: "#3fe48d", hue: 149, line: "Flipper Zero, ESP32 and RP2040 tools" },
];
export const category = (id: Category) => categories.find((c) => c.id === id)!;

export type Offer = {
  id: string;
  cat: Category;
  name: string;
  /** One line that says what you get. */
  line: string;
  price: number;
  /** The price is where it starts: the final one is in a written quote. */
  from: boolean;
  /** How long it takes, or its format. */
  time?: string;
  points: string[];
  /** Its own page. */
  href: string;
  image: string;
  badge?: string;
  /** Combos: the offers inside. */
  items?: string[];
  /** Gadgets come in versions: those are picked on the product's page. */
  product?: Product;
  /** The offers (deals.ts) count for it. */
  deal: boolean;
};

/** What a combo saves compared to buying its parts one by one, in percent. 0 means it costs what the parts cost. */
export const comboSaving = 0;

const art = (name: string) => `/store/${name}.webp`;

const websites: Offer[] = [
  ...packages.map((p) => ({
    id: `web-${p.id}`,
    cat: "websites" as const,
    name: `${p.name} website`,
    line: p.tagline,
    price: p.from,
    from: true,
    time: p.time,
    points: p.features,
    href: p.id === "launch" ? "/services/business-websites" : "/services/3d-websites",
    image: art(`web-${p.id}`),
    deal: true,
  })),
];
websites.splice(2, 0, {
  id: "web-store",
  cat: "websites",
  name: "Online store",
  line: "Sell your own products, with orders on WhatsApp or online payment",
  price: storeFrom,
  from: true,
  points: ["Product pages with options", "Cart and checkout", "WhatsApp orders or a payment gateway", "Made for phones first"],
  href: "/services/ecommerce-websites",
  image: art("web-store"),
  deal: true,
});

const ADS: Record<string, [name: string, ...points: string[]]> = {
  reel: ["Reel ad", "Vertical, 6 to 30 seconds", "For Instagram, TikTok and Shorts"],
  product: ["3D product ad", "Your product rebuilt in 3D", "Square or wide"],
  launch: ["Launch trailer", "Wide, 30 to 60 seconds", "For an app, a store or a brand"],
  banner: ["Motion banner", "A moving loop", "For your website and posts"],
};
const ads: Offer[] = adServices.map((a) => ({
  id: `ad-${a.id}`,
  cat: "ads",
  name: ADS[a.id][0],
  line: a.desc,
  price: a.from,
  from: true,
  time: a.format,
  points: ADS[a.id].slice(1),
  href: "/services/video-ads",
  image: art(`ad-${a.id}`),
  deal: true,
}));

const gadgets: Offer[] = products.map((p) => ({
  id: p.id,
  cat: "gadgets",
  name: p.name,
  line: p.short[0].toUpperCase() + p.short.slice(1),
  price: Math.min(p.price, ...(p.variants?.map((v) => v.price) ?? [])),
  from: !!p.variants,
  points: [],
  href: `/shop/${p.id}`,
  image: p.image,
  badge: p.badge,
  product: p,
  deal: deals.gadgets,
}));

const single = [...websites, ...ads, ...gadgets];
const combo = (id: string, name: string, line: string, items: string[]): Offer => {
  const parts = items.map((i) => single.find((o) => o.id === i)!);
  const sum = parts.reduce((n, o) => n + o.price, 0);
  return {
    id: `combo-${id}`,
    cat: "combos",
    name,
    line,
    price: Math.round(sum * (1 - comboSaving / 100)),
    from: parts.some((o) => o.from),
    points: parts.map((o) => o.name),
    href: "/store#combos",
    image: art(`combo-${id}`),
    items,
    deal: parts.some((o) => o.deal),
  };
};
const combos: Offer[] = [
  combo("launch", "Launch combo", "A website, and a reel that tells people about it", ["web-launch", "ad-reel"]),
  combo("studio", "Studio combo", "A 3D website, and your product as a 3D ad", ["web-studio", "ad-product"]),
  combo("legend", "Legend combo", "A whole 3D world, and a trailer to open it with", ["web-legendary", "ad-launch"]),
  combo("social", "Social combo", "A reel and a moving banner in the same style", ["ad-reel", "ad-banner"]),
  combo("usb", "USB starter combo", "Two boards to learn USB automation with", ["digispark-attiny85", "rp2040-usb-dongle"]),
];

export const offers: Offer[] = [...websites, ...ads, ...combos, ...gadgets];
export const offer = (id: string) => offers.find((o) => o.id === id);
export const offersIn = (cat: Category) => offers.filter((o) => o.cat === cat);
/** What the parts of a combo cost one by one. */
export const partsPrice = (o: Offer) => (o.items ?? []).reduce((n, i) => n + (offer(i)?.price ?? 0), 0);
const cut = (o: Offer, percent: number) => Math.round((o.price * percent) / 100);
/** What something costs today, for everybody. `newYear`: is that offer on? */
export const priceNow = (o: Offer, newYear: boolean) => (o.deal && newYear ? o.price - cut(o, deals.newYear.percent) : o.price);
/** What something costs with every offer it can get. */
export const bestPrice = (o: Offer, newYear: boolean) => (o.deal ? priceNow(o, newYear) - cut(o, deals.follow) - (o.price >= deals.first.from ? deals.first.off : 0) : o.price);
/** The lowest price in a category. */
export const startsAt = (cat: Category, newYear = false) => Math.min(...offersIn(cat).map((o) => priceNow(o, newYear)));

/** The first shelf people see: something from everything. */
export const picks = ["web-launch", "ad-reel", "combo-launch", "flipper-zero", "web-studio", "ad-product", "combo-usb", "t-embed-cc1101"].map((id) => offer(id)!);

/** What goes well with something already in the cart. Only pairs that are also sold as a combo, or made to be used together. */
const PAIRS: [string, string][] = [
  ["web-launch", "ad-reel"],
  ["web-studio", "ad-product"],
  ["web-store", "ad-reel"],
  ["web-legendary", "ad-launch"],
  ["ad-reel", "ad-banner"],
  ["ad-launch", "web-launch"],
  ["ad-banner", "ad-reel"],
  ["ad-product", "web-studio"],
  ["digispark-attiny85", "rp2040-usb-dongle"],
  ["rp2040-usb-dongle", "digispark-attiny85"],
];
export function goesWith(ids: string[]) {
  const inside = new Set(ids.flatMap((id) => [id.split(":")[0], ...(offer(id)?.items ?? [])]));
  const hit = PAIRS.find(([a, b]) => inside.has(a) && !inside.has(b));
  return hit ? offer(hit[1]) : undefined;
}

export const buySteps = [
  { title: "Pick", text: "Put websites, ads, combos and gadgets in one cart." },
  { title: "Send", text: "Send the cart on WhatsApp or Instagram. The message is written for you." },
  { title: "Confirm", text: "KNC404 answers with the final price, the delivery time and how to pay. Nothing is charged before that." },
];
