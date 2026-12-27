import { allDeals, dealText, deals } from "@/content/deals";
import { products, site, type Product } from "@/content/site";
import { money } from "./cart-text";

/** A full address on this site. */
export const abs = (path = "/") => (path === "/" ? site.url : `${site.url}${path}`);

export const lowest = (p: Product) => Math.min(...(p.variants?.map((v) => v.price) ?? [p.price]));
export const highest = (p: Product) => Math.max(...(p.variants?.map((v) => v.price) ?? [p.price]));
/** "₹599", or "from ₹984" when there is a choice. */
export const priceText = (p: Product) => `${p.variants ? "from " : ""}${money(lowest(p))}`;

export const STUDIO = `${site.url}/#studio`;

/** The path from the home page to here, for search results. */
export const crumbList = (items: { name: string; path: string }[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [{ name: "Home", path: "/" }, ...items].map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: abs(c.path) })),
});

/** A product exactly as the page shows it. Stock isn't known here, so it isn't claimed. */
export const productData = (p: Product) => {
  const offer = { "@type": "Offer", priceCurrency: "INR", url: abs(`/shop/${p.id}`), seller: { "@id": STUDIO }, ...(p.ships ? { availability: "https://schema.org/PreOrder" } : {}) };
  return {
  "@type": "Product",
  "@id": `${abs(`/shop/${p.id}`)}#product`,
  name: p.name,
  description: p.desc,
  image: abs(p.image),
  sku: p.id,
  category: p.kind,
  ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
  offers: p.variants
    ? {
        "@type": "AggregateOffer",
        lowPrice: lowest(p),
        highPrice: highest(p),
        priceCurrency: "INR",
        offerCount: p.variants.length,
        offers: p.variants.map((v) => ({ ...offer, name: `${p.name}, ${v.label}`, price: v.price })),
      }
    : { ...offer, price: p.price },
  };
};

const list = (parts: string[]) => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`);

/** What a search result says under the title. */
export const productBlurb = (p: Product) =>
  p.ships ? `${p.name} in India ${priceText(p)}, not shipping yet: ${p.short}.` : `Buy ${p.name} in India ${p.variants ? "from" : "for"} ${money(lowest(p))}: ${p.short}. Specs, box contents and ordering on WhatsApp.`;

/** The products that search engines and AI tools are told about. */
export const listed = products.filter((p) => !p.unlisted);

/** Questions people ask about a product, answered from its own facts and the store's rules. */
export function productFaq(p: Product) {
  const price = p.variants
    ? `At KNC404 ${p.name} costs ${list(p.variants.map((v) => `${money(v.price)} (${v.label})`))}.`
    : `${p.name} costs ${money(p.price)} at KNC404.`;
  return [
    { q: `What is the price of ${p.name} in India?`, a: `${price} Prices are in Indian rupees.` },
    ...(p.ships ? [{ q: `When is ${p.name} available?`, a: `${p.ships} The date can still change, so ask on WhatsApp before you order.` }] : []),
    { q: `How do I order ${p.name}?`, a: "Add it to the cart and send the order on WhatsApp or Instagram: the message is written for you. KNC404 then confirms availability, delivery time and how to pay." },
    { q: `Can I cancel or return ${p.name}?`, a: "You can cancel for a full refund any time before it is dispatched. If it arrives damaged, defective or wrong, report it within 48 hours of delivery with an unboxing video and you get a replacement or a full refund. Opened electronics and security tools can't be returned for a change of mind." },
    { q: `What may I use ${p.name} for?`, a: "Learning, your own projects, and testing you have permission for. Use it only on networks, devices and systems you own or have written permission to test." },
  ];
}

/** What people compare before they buy. Every answer comes from the specs on the product pages. */
export const shopFaq = [
  {
    q: "What is the difference between Flipper Zero and Flipper One?",
    a: "Flipper Zero is an offline hardware tool for Sub-GHz radio, RFID, NFC, infrared and GPIO. Flipper One is a pocket Linux computer with Wi-Fi 6E and two Ethernet ports, made for networking, with 5G and SDR radio as add-on modules. Flipper One is not shipping yet: its maker plans the first deliveries from July 2027.",
  },
  {
    q: "What is the difference between Flipper Zero and the LILYGO T-Embed CC1101 Plus?",
    a: "Both work with Sub-GHz radio, NFC, infrared and Bluetooth LE. Flipper Zero adds 125 kHz RFID, iButton and a hardware header, with a large app library. The T-Embed adds Wi-Fi, a 2.4 GHz nRF24 radio and a colour screen, and costs much less.",
  },
  {
    q: "What is the cheapest board to learn USB keyboard automation?",
    a: `The Digispark ATtiny85 at ${money(products.find((p) => p.id === "digispark-attiny85")!.price)}, programmed from the Arduino IDE. The Waveshare RP2040-One at ${money(products.find((p) => p.id === "rp2040-usb-dongle")!.price)} is the next step up: it is much faster, and you program it in CircuitPython, MicroPython or C/C++.`,
  },
  {
    q: "How do I order, and when do I pay?",
    a: "Put what you want in the cart and send it on WhatsApp or Instagram. The message is written for you. KNC404 then confirms availability and delivery time, and tells you how to pay.",
  },
  {
    q: "Can I cancel an order?",
    a: "Yes, for a full refund, any time before it is dispatched. Items that arrive damaged, defective or wrong are replaced or refunded if you report them within 48 hours of delivery with an unboxing video.",
  },
];

/** Buying from the store: the same rules as on the policy pages, in short. */
export const storeFaq = [
  { q: "Can I buy a website and a gadget together?", a: "Yes. Websites, video ads, combos and gadgets go into the same cart and into the same WhatsApp message." },
  { q: "Why do some prices say \"from\"?", a: "Websites and ads are made for you, so the final price depends on what you need. You get a fixed written quote before any work begins. Gadgets have the price that is shown." },
  { q: "Is there a discount?", a: `Yes, ${allDeals.length === 3 ? "three" : "two"}. ${allDeals.join(" ")} ${dealText.both}` },
  { q: "What are the free ads on my first order?", a: `${dealText.ads} The ads run for ${deals.first.days}.` },
  { q: "What is a combo?", a: "Things that belong together in one order, for example a website and the reel that announces it. You talk to one person, and the website and the ad are made in the same style." },
  { q: "When do I pay?", a: "Not in the cart. After your message KNC404 confirms the price and the delivery time. Websites and ads: 50% to start and 50% before launch. You pay by UPI or bank transfer." },
  { q: "Can I cancel?", a: "A gadget can be cancelled for a full refund any time before it is dispatched. Websites and ads: if you cancel before the design work has started, your advance is refunded in full." },
];
