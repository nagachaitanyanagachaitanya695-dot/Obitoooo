import { money } from "@/lib/cart-text";
import { ad, web } from "./prices";
import { products, site } from "./site";

/**
 * Guides: one question people search for, answered in full.
 * HONESTY RULE (as in services.ts): prices are our own and come from site.ts, everything else is general
 * knowledge anyone can check. No invented numbers, customers or market prices.
 */
export type Guide = {
  slug: string;
  /** Short name for links. */
  name: string;
  h1: string;
  title: string;
  description: string;
  /** The whole answer in the first paragraph. */
  answer: string;
  date: string;
  parts: { h: string; p?: string[]; list?: string[]; table?: { label: string; head: string[]; rows: string[][] } }[];
  faq: { q: string; a: string }[];
  /** Where a reader who wants it goes next. */
  next: { label: string; href: string }[];
};

const price = (id: string) => {
  const p = products.find((x) => x.id === id)!;
  return p.variants ? `from ${money(Math.min(...p.variants.map((v) => v.price)))}` : money(p.price);
};
const PERMISSION = "Use tools like these only on devices, cards and networks that are yours, or that you have written permission to test. Copying somebody else's card or getting into their system is against the law, whatever tool is used.";

export const guides: Guide[] = [
  {
    slug: "3d-website-cost-india",
    name: "3D website cost in India",
    h1: "3D website cost in India",
    title: "3D Website Cost in India: Prices & What You Get",
    description: `What a 3D website costs in India: from ${web.studio} with a custom 3D hero, from ${web.legendary} for a full 3D world. What changes the price, and how to save.`,
    answer: `At ${site.brand} a website with a custom 3D hero starts at ${web.studio} and takes 3 to 4 weeks. A full 3D world that the visitor moves through starts at ${web.legendary} and takes 5 to 8 weeks. A one-page site with motion but no custom 3D starts at ${web.launch}. Other studios charge very different prices, because "3D website" can mean anything from one turning object to a whole game-like world.`,
    date: "2026-12-28",
    parts: [
      {
        h: "The price for each kind of 3D",
        table: {
          label: "3D website prices",
          head: ["Kind of site", "What it is", "Starts at", "Time"],
          rows: [
            ["Motion, no custom 3D", "One scroll page with animation", web.launch, "1–2 weeks"],
            ["3D hero", "Up to 6 pages, a real-time 3D scene on the first screen", web.studio, "3–4 weeks"],
            ["Full 3D world", "The whole page is a 3D place, the camera follows the scroll", web.legendary, "5–8 weeks"],
          ],
        },
        p: [`These are ${site.brand}'s starting prices. The final price is fixed in a written quote before any work begins.`],
      },
      {
        h: "What makes it cost more or less",
        list: [
          "The 3D models: a simple shape is quick, a detailed product or character takes days",
          "How much moves: one turning object, or a scene that answers to touch, drag and scroll",
          "The number of pages and the texts and photos they need",
          "Extras such as a shop, bookings or an editor for your content",
          "Phones: making a 3D scene run smoothly on cheap phones is real work, and it should be part of the quote",
        ],
      },
      {
        h: "Costs people forget",
        p: ["The build is not the only cost. A domain is paid every year. Hosting is free or cheap for small sites and grows with the visitors. Paid plugins, fonts or photos cost extra if you want them. Ask for these in writing before you start."],
      },
      {
        h: "How to spend less",
        list: [
          "Put 3D on the first screen only, and keep the other pages simple",
          "Use one strong object instead of five small ones",
          "Have your logo, texts and photos ready, so no time is lost",
          "Start small and add pages later",
        ],
      },
      {
        h: "Questions to ask any studio",
        list: [
          "Is it real-time 3D (WebGL), or a video that looks like 3D?",
          "Can I open one of your sites on my own phone right now?",
          "What happens on a phone that can't show 3D?",
          "How many rounds of changes are included?",
          "Who owns the code at the end?",
        ],
      },
    ],
    faq: [
      { q: "Is a 3D website bad for Google?", a: "Not by itself. Google reads text, so the words must be real text in the page and not only painted inside the 3D scene. The page must also load quickly on phones." },
      { q: "Do I need a 3D website?", a: "Only if the first impression sells for you: a product, a launch, a portfolio, a brand. If people just need your address and phone number, a normal business website does the job for less." },
      { q: "Can I add 3D to the website I already have?", a: "Often yes. A 3D scene can be placed on the first screen of an existing site. It depends on how the site was built, so send the link and ask." },
    ],
    next: [
      { label: "3D website design", href: "/services/3d-websites" },
      { label: "See prices in the store", href: "/store#websites" },
    ],
  },
  {
    slug: "website-under-10000-rupees",
    name: "Website under ₹10,000",
    h1: "A website under ₹10,000",
    title: "Website Under ₹10,000 in India: What You Really Get",
    description: `Yes, you can get a good website under ₹10,000 in India: one well-made page. What fits in the budget, what doesn't, and what to check before you pay.`,
    answer: `Yes, a good website for less than ₹10,000 is possible in India, if you ask for one well-made page and not for ten. ${site.brand}'s one-page website starts at ${web.launch} and takes 1 to 2 weeks. An online store, many pages or custom 3D don't fit into this budget.`,
    date: "2026-12-28",
    parts: [
      {
        h: "What fits into ₹10,000",
        list: ["One long page: who you are, what you sell, photos, prices, contact", "A WhatsApp button, so customers can write to you with one tap", "A design that works on phones first", "The basics for Google: title, description, fast loading"],
      },
      {
        h: "What usually doesn't",
        list: [`An online store with a cart and payment (at ${site.brand} from ${web.store})`, `Several pages you can edit yourself (from ${web.studio})`, "Custom 3D scenes", "Writing all texts and taking photos for you"],
      },
      {
        h: "Do it yourself, or have it made?",
        table: {
          label: "Ways to get a cheap website",
          head: ["Way", "Good", "Not so good"],
          rows: [
            ["Free website builder", "No cost to start", "Often shows the builder's name, own domain costs extra, you do all the work"],
            ["Ready-made template", "Quick and cheap", "Looks like many other sites"],
            ["One page made for you", "Fits your business, somebody helps you", "Costs more than doing it yourself"],
          ],
        },
      },
      {
        h: "Check this before you pay",
        list: ["Is the domain registered in your name?", "What do domain and hosting cost next year?", "Do you get the login and the code?", "How many changes are included?", "Is the price fixed in writing?", "Can you open other sites they made, on your phone?"],
      },
    ],
    faq: [
      { q: "Is one page enough for a small business?", a: "For many it is: a salon, a coaching class, a photographer, a small shop. One clear page with prices, photos and a WhatsApp button is better than five empty ones. You can add pages later." },
      { q: "Will a cheap website come up on Google?", a: "It can. Google doesn't look at what a site cost. It needs useful text, fast loading and time. A new site often takes weeks before it shows up." },
      { q: "Is the domain included?", a: `At ${site.brand} the domain and paid services are billed at cost, only if you need them, and agreed with you first. Ask every studio about this.` },
    ],
    next: [
      { label: "Business websites", href: "/services/business-websites" },
      { label: "See prices in the store", href: "/store#websites" },
    ],
  },
  {
    slug: "reel-ad-cost-india",
    name: "Reel ad cost in India",
    h1: "Reel ad cost in India",
    title: "Reel & Video Ad Cost in India: Making vs Running",
    description: `What an Instagram reel ad costs in India: making one starts at ${ad.reel} at ${site.brand}, a 3D product ad at ${ad.product}. Why making and running an ad are two bills.`,
    answer: `A video ad has two costs: making it and showing it. At ${site.brand} making a vertical reel ad of 6 to 30 seconds starts at ${ad.reel}, and a 3D product ad starts at ${ad.product}. Showing it to people costs extra: that money goes to Instagram or YouTube, and you choose the amount.`,
    date: "2026-12-28",
    parts: [
      {
        h: "What making the video costs",
        table: {
          label: "Video ad prices",
          head: ["Ad", "Format", "Starts at"],
          rows: [
            ["Motion banner", "Moving picture for a site or post", ad.banner],
            ["Reel ad", "Vertical, 6 to 30 seconds", ad.reel],
            ["3D product ad", "Square or wide, your product in 3D", ad.product],
            ["Launch trailer", "Wide, 30 to 60 seconds", ad.launch],
          ],
        },
        p: [`These are ${site.brand}'s starting prices. You get a fixed quote first.`],
      },
      {
        h: "What showing it costs",
        p: ["You set a daily budget in Meta's or Google's ad manager, and you can stop at any time. Start small, look at which video people watch to the end, and only then spend more on that one. Posting the reel on your own page costs nothing."],
      },
      {
        h: "What makes a reel ad work",
        list: ["Something happens in the first 2 seconds", "One message, not five", "It can be understood without sound", "The product is big and easy to see on a phone", "It ends with one thing to do: message, visit or buy"],
      },
      {
        h: "What to send the person who makes it",
        list: ["What you sell and who buys it", "Photos or a short clip of the product", "Your logo and colours", "Two or three ads you like", "Where people should go at the end"],
      },
    ],
    faq: [
      { q: "How long should a reel ad be?", a: "As short as the message allows. 6 to 15 seconds is enough for one product and one reason to buy it." },
      { q: "Can I use any song?", a: "No. Songs you hear in reels are often not cleared for ads. Use music that is licensed for commercial use, or a video that works without a song." },
      { q: "What is a 3D product ad?", a: "The product is rebuilt as a 3D model, so it can spin, open or fly without a camera, a studio or a finished product." },
    ],
    next: [
      { label: "Video ads", href: "/services/video-ads" },
      { label: "See ads in the store", href: "/store#ads" },
    ],
  },
  {
    slug: "flipper-zero-alternatives-india",
    name: "Flipper Zero alternatives in India",
    h1: "Flipper Zero alternatives in India",
    title: "Flipper Zero Alternatives in India, with Prices",
    description: `Cheaper devices than the Flipper Zero, with prices in rupees: LILYGO T-Embed CC1101 (${price("t-embed-cc1101")}), M5Stack Cardputer (${price("m5-cardputer")}) and Tinny Hunter (${price("tinny-hunter")}) compared.`,
    answer: `The closest alternative to the Flipper Zero is the LILYGO T-Embed CC1101 Plus: it also has Sub-GHz radio, NFC and infrared, and adds Wi-Fi. In our shop it costs ${price("t-embed-cc1101")}, the Flipper Zero ${price("flipper-zero")}. For learning to code on a pocket device, the M5Stack Cardputer costs ${price("m5-cardputer")}. None of them is as finished as the Flipper Zero: you install and set up more yourself.`,
    date: "2026-12-28",
    parts: [
      {
        h: "Compared",
        table: {
          label: "Flipper Zero and its alternatives",
          head: ["Device", "Our price", "Sub-GHz", "NFC", "Infrared", "Wi-Fi", "Best for"],
          rows: [
            ["Flipper Zero", price("flipper-zero"), "Yes", "Yes", "Yes", "Add-on board", "Everything ready to use"],
            ["T-Embed CC1101 Plus", price("t-embed-cc1101"), "Yes", "Yes", "Yes", "Yes", "The most radio for the money"],
            ["M5Stack Cardputer", price("m5-cardputer"), "No", "No", "Sends only", "Yes", "Learning to code, a real keyboard"],
            ["Tinny Hunter", price("tinny-hunter"), "No", "No", "No", "Looks at channels only", "Seeing what happens on 2.4 GHz"],
          ],
        },
      },
      { h: "Take the Flipper Zero if", list: ["You want it to work out of the box", "You need 125 kHz RFID or iButton: the others here don't have them", "You want the big app library and the phone app"] },
      { h: "Take an alternative if", list: ["You like to install firmware and try things", "You want Wi-Fi built in", "You are learning and don't want to spend much"] },
      {
        h: "Before you buy in India",
        p: [
          "All of these send radio signals. Wireless devices that are imported into India generally need approval under the rules of the WPC (Wireless Planning and Coordination wing), and customs can stop a parcel without the right papers. Ask any seller, and that includes us, about the papers, the delivery time and the warranty before you pay.",
          PERMISSION,
        ],
      },
    ],
    faq: [
      { q: "Which is the cheapest Flipper Zero alternative?", a: `In our shop it is the Tinny Hunter at ${price("tinny-hunter")}, but it only works on 2.4 GHz. The cheapest one with Sub-GHz, NFC and infrared together is the T-Embed CC1101 Plus at ${price("t-embed-cc1101")}.` },
      { q: "Can an ESP32 board replace a Flipper Zero?", a: "Partly. An ESP32 brings Wi-Fi and Bluetooth. For Sub-GHz it needs a CC1101 radio, and for cards an NFC reader. The T-Embed CC1101 Plus is an ESP32-S3 with those parts already inside." },
      { q: "Is it a good device for beginners?", a: "The Cardputer is, if you want to learn programming: it has a keyboard and a screen and needs nothing else. If you want to learn about radio and cards, the Flipper Zero is the easiest to use." },
    ],
    next: [
      { label: "T-Embed CC1101 Plus", href: "/shop/t-embed-cc1101" },
      { label: "Cardputer", href: "/shop/m5-cardputer" },
      { label: "Flipper Zero", href: "/shop/flipper-zero" },
    ],
  },
  {
    slug: "usb-rubber-ducky-alternatives-india",
    name: "USB Rubber Ducky alternatives",
    h1: "USB Rubber Ducky alternatives",
    title: `USB Rubber Ducky Alternatives in India, from ${price("digispark-attiny85")}`,
    description: `Boards that type like a keyboard, for learning and authorised tests: Digispark (${price("digispark-attiny85")}), RP2040-One (${price("rp2040-usb-dongle")}), USB D-Byte (${price("usb-d-byte")}) and the original.`,
    answer: `Three cheap boards can act as a USB keyboard like the Hak5 USB Rubber Ducky: the Digispark ATtiny85 (${price("digispark-attiny85")}), the Waveshare RP2040-One (${price("rp2040-usb-dongle")}) and the USB D-Byte (${price("usb-d-byte")}). For learning, take an RP2040 board: it is fast, has much more memory and can be programmed in Python. The original costs ${price("hak5-rubber-ducky")} in our shop and is the easiest to use.`,
    date: "2026-12-28",
    parts: [
      {
        h: "Compared",
        table: {
          label: "USB Rubber Ducky and its alternatives",
          head: ["Board", "Our price", "Chip", "Programmed in", "Looks like"],
          rows: [
            ["Digispark ATtiny85", price("digispark-attiny85"), "ATtiny85, about 6 KB for programs", "Arduino", "Bare board"],
            ["Waveshare RP2040-One", price("rp2040-usb-dongle"), "RP2040, 4 MB", "CircuitPython, MicroPython, C", "Bare board"],
            ["USB D-Byte", price("usb-d-byte"), "RP2040, 4 to 16 MB", "Depends on the firmware", "USB stick with a mode switch"],
            ["Hak5 USB Rubber Ducky", price("hak5-rubber-ducky"), "Made by Hak5", "DuckyScript", "USB stick"],
          ],
        },
      },
      { h: "What they are good for", list: ["Typing the same setup on many computers of your own", "Your own macro keys and shortcuts", "Learning how USB keyboards talk to a computer", "Testing, with permission, if a company's computers accept unknown USB devices"] },
      { h: "Which one to take", list: ["The lowest price and small macros: Digispark", "Learning Python and room to grow: RP2040-One", "The same chip in a case with a switch: USB D-Byte", "Professional tests with ready tools: the original"] },
      { h: "Stay on the right side", p: [PERMISSION] },
    ],
    faq: [
      { q: "Digispark or RP2040?", a: `RP2040, if you can spend a little more. It costs ${price("rp2040-usb-dongle")} instead of ${price("digispark-attiny85")}, has far more memory and is easier to program again and again.` },
      { q: "Do I have to know programming?", a: "A little helps. With CircuitPython a first keyboard shortcut is only a few lines, and there are many free examples." },
      { q: "Do they work on every computer?", a: "Computers see them as a normal USB keyboard, so mostly yes. The keyboard layout must match, and some companies block unknown USB devices." },
    ],
    next: [
      { label: "RP2040-One", href: "/shop/rp2040-usb-dongle" },
      { label: "Digispark ATtiny85", href: "/shop/digispark-attiny85" },
      { label: "USB D-Byte", href: "/shop/usb-d-byte" },
      { label: "USB Rubber Ducky", href: "/shop/hak5-rubber-ducky" },
    ],
  },
];

/** The guides that send people to this page. */
export const guidesFor = (path: string) => guides.filter((g) => g.next.some((n) => n.href === path));
