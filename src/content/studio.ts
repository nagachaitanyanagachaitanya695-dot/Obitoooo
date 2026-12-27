/**
 * Studio content: portfolio, about, process, pricing rules, FAQ and inquiry options.
 *
 * HONESTY RULES for this file:
 * - Every project below is a real build by KNC, or is marked `placeholder: true`.
 * - No invented clients, testimonials, statistics or results. "Results" only state facts
 *   that can be checked (what shipped, where it lives, what it does).
 * - Policy values (revisions, payment split, support period) are KNC's defaults. Edit them here.
 */
import { dealText } from "./deals";
import { ad, web } from "./prices";
import { adServices, packages, storeFrom } from "./site";

export const categories = ["Websites", "E-commerce", "AI Applications", "Branding", "Advertisements"] as const;
export type Category = (typeof categories)[number];

export type CaseStudy = {
  slug: string;
  title: string;
  category: Category;
  year: string;
  /** One line for cards. */
  summary: string;
  cover: string;
  /** Tall images (phone screens, 9:16 frames) are laid out differently. */
  coverTall?: boolean;
  tech: string[];
  role: string;
  live?: { label: string; href: string };
  objective: string;
  /** Development process, in order. */
  process: { step: string; text: string }[];
  features: string[];
  /** Only checkable facts. */
  results: string[];
  gallery: { src: string; alt: string; tall?: boolean }[];
  video?: { src: string; poster: string };
};

export const caseStudies: CaseStudy[] = [
  {
    slug: "knc404",
    title: "KNC404.com",
    category: "Websites",
    year: "2026",
    summary: "This website: a cinematic 3D studio site with a scroll story, a code-built katana and a store that checks out on WhatsApp.",
    cover: "/work/knc404-hero-3.jpg",
    tech: ["Next.js 16", "React 19", "TypeScript", "Three.js", "React Three Fiber", "GLSL shaders", "GSAP", "Lenis", "Tailwind CSS 4", "Vercel"],
    role: "Concept, design, 3D, development and deployment",
    live: { label: "knc404.com", href: "https://knc404.com" },
    objective:
      "Build a studio site that proves 3D and motion skill in the first seconds, explains what KNC does without a wall of text, and lets visitors buy products or book a project without needing a backend checkout.",
    process: [
      { step: "Concept", text: "A '404 — boring websites not found' idea: the site positions KNC as the error in a system of template websites." },
      { step: "3D direction", text: "An endless castle of paper-door rooms that slides, turns and rebuilds itself, an original 'void eye' in a custom GLSL shader, painted fire and water, and a katana modelled entirely in code (no downloaded models)." },
      { step: "Motion", text: "GSAP ScrollTrigger choreography with Lenis smooth scrolling: a pinned manifesto, a 3D work flythrough, chapter labels that decode on scroll." },
      { step: "Commerce & contact", text: "A store for websites, ads, combos and gadgets, with a cart that keeps state in the browser and sends an itemised order to WhatsApp or Instagram, plus a contact picker that never prints the phone number or email." },
      { step: "Ship", text: "Static pages on Vercel, deployed automatically from GitHub on every push to main." },
    ],
    features: [
      "Full-screen WebGL scene shared by every page, with a quiet fallback when WebGL is unavailable",
      "Hero headline that tilts toward the cursor; a click sends a flying cut from the sword into the castle: rooms turn, doors slam open, paper cranes scatter and the fire changes element",
      "Pinned manifesto and a 3D project flythrough driven by scroll",
      "One store and one cart for websites, ads, combos and gadgets",
      "Contact picker for WhatsApp, Instagram and email that opens the apps directly",
    ],
    results: [
      "Live in production at knc404.com",
      "Every push to the main branch deploys automatically",
      "Every 3D model is our own work, built with code: no paid themes, templates or downloaded 3D models",
    ],
    gallery: [
      { src: "/work/knc404-hero-3.jpg", alt: "KNC404.com hero: 'Crafting the extraordinary' with the blue katana in a lantern-lit castle" },
      { src: "/work/knc404-manifesto.jpg", alt: "Pinned manifesto line while the camera falls through the castle" },
      { src: "/work/knc404-work.jpg", alt: "3D work flythrough showing a concept storefront screen" },
      { src: "/work/knc404-phone-3.jpg", alt: "KNC404.com hero on a phone", tall: true },
    ],
  },
  {
    slug: "knc-store",
    title: "The KNC Store",
    category: "E-commerce",
    year: "2026",
    summary: "A store inside the studio site: websites, ads, combos and gadgets in one cart, option pickers, and an itemised WhatsApp checkout.",
    cover: "/work/store-hero-2.jpg",
    tech: ["React 19", "TypeScript", "Three.js", "GSAP", "Local storage cart", "WhatsApp / Instagram deep links"],
    role: "Store design and development",
    live: { label: "See the store", href: "/store" },
    objective:
      "Sell physical products from the studio site without a payment gateway or backend, while still making each order clear and unambiguous for both sides.",
    process: [
      { step: "Product data", text: "One editable list of everything for sale: gadgets with photos, specs and variants, website packages, ads, and combos made from them." },
      { step: "Product cards", text: "One card for everything, in the colour of its category. Websites and ads have no photos, so their product pictures are 3D renders made for the store." },
      { step: "Variants", text: "Pick-one options (for example flash size or bundle). Each option becomes its own cart line with its own price." },
      { step: "Checkout", text: "The cart builds an itemised message (item, option, quantity, price, total) and opens WhatsApp with it prefilled, or copies it for Instagram." },
    ],
    features: [
      "Variant pickers that change the price badge and carry the option into the order",
      "Work that is quoted, like a website, is marked 'from' on the card, in the total and in the message",
      "The cart suggests what goes well with what is already in it",
      "Offers are ticked in the cart: the total and the order message follow",
      "Expandable details per product: description, features, spec table and box contents",
      "Cart that survives page reloads",
    ],
    results: [
      "Live at knc404.com/store",
      "Orders arrive as a ready-to-read WhatsApp message with every line itemised",
    ],
    gallery: [
      { src: "/work/store-hero-2.jpg", alt: "The store page: buy anything, one cart" },
      { src: "/work/store-cards-2.jpg", alt: "Combo cards with prices and buy buttons" },
      { src: "/work/store-phone-2.jpg", alt: "Store product card on a phone", tall: true },
    ],
  },
  {
    slug: "cut-through-the-noise",
    title: "Cut Through the Noise",
    category: "Advertisements",
    year: "2026",
    summary: "A 20-second vertical brand ad for KNC: kinetic type over real site captures, built in code with Remotion.",
    cover: "/work/ad-hook.jpg",
    coverTall: true,
    tech: ["Remotion", "React", "OpenMontage pipeline", "Playwright captures", "FFmpeg"],
    role: "Script, edit, motion design and render",
    live: { label: "Watch it in the Ads section", href: "/#ads" },
    objective: "A 9:16 reel for Instagram that says what KNC does in 20 seconds and ends on a clear call to action.",
    process: [
      { step: "Brief & script", text: "Hook ('Most websites are forgettable'), turn, proof, range and CTA, mapped to exact seconds." },
      { step: "Capture", text: "Screens captured from the real site. No stock footage and no AI-generated imagery." },
      { step: "Edit", text: "Kinetic type in the site's own fonts, hard cuts with a red flash and camera shake on the beat, an end card with the void eye." },
      { step: "Render", text: "Rendered at 1080×1920, then a 1.6 MB web version so it plays smoothly on phones." },
    ],
    features: ["20 seconds, 9:16 vertical", "Kinetic typography in Anton and Instrument Serif", "Licensed music track (Pixabay Content License)", "No prices, phone numbers or emails on screen"],
    results: ["Plays in the 9:16 reel frame on the home page", "Master file at 1080×1920; web version at 720×1280"],
    gallery: [
      { src: "/work/ad-hook.jpg", alt: "Ad frame: 'Most websites are forgettable.'", tall: true },
      { src: "/work/ad-turn.jpg", alt: "Ad frame: 'Yours shouldn't be.'", tall: true },
      { src: "/work/ad-proof.jpg", alt: "Ad frame from the proof section", tall: true },
      { src: "/work/ad-endcard.jpg", alt: "Ad end card with the void eye and call to action", tall: true },
    ],
    video: { src: "/ads/obito_ad_web.mp4", poster: "/ads/obito_ad_poster.jpg" },
  },
  {
    slug: "void-eye",
    title: "The Void Eye",
    category: "Branding",
    year: "2026",
    summary: "KNC's original mark: one eye that works as a logo, a favicon, a WebGL shader and a video end card.",
    cover: "/work/eye-mark.jpg",
    tech: ["SVG", "GLSL", "Three.js", "CSS animation"],
    role: "Identity design",
    objective: "An original mark that feels at home in an anime-inspired, cinematic world without borrowing anyone else's iconography.",
    process: [
      { step: "Shape", text: "A red iris, a segmented lens ring, a tick dial and a pupil, drawn on a simple 100-unit grid." },
      { step: "Systems", text: "The same geometry is used as an SVG logo, the favicon, the emblem on product boxes and the ad end card." },
      { step: "Motion", text: "A shader version in the 3D scene: gaze follows the cursor, the ring spins, and a click makes it flare." },
    ],
    features: ["Vector logo that stays sharp at 16 px and on a billboard", "Animated WebGL version in the site's 3D scene", "Used consistently across site, store and video"],
    results: ["In use as the logo, favicon and product emblem across knc404.com", "Used as the end card of the KNC brand ad"],
    gallery: [
      { src: "/work/eye-mark.jpg", alt: "The void eye mark on black" },
      { src: "/work/eye-in-castle.jpg", alt: "The void eye at the end of the castle, ringed by fire and water" },
      { src: "/work/ad-endcard.jpg", alt: "The void eye on the ad end card", tall: true },
    ],
  },
];

/** Categories with no real project yet. Shown as clearly labelled placeholders. */
export const placeholders: { category: Category; title: string; text: string }[] = [
  {
    category: "AI Applications",
    title: "Your AI product",
    text: "Placeholder: no AI case study yet. This slot is reserved for the first AI application KNC ships: chat interfaces, AI-assisted tools and dashboards.",
  },
];

/* ------------------------------------------------------------------ */

export const about = {
  title: "A one-person studio that builds like a team.",
  /** One sentence that stands on its own: for search engines and AI answers. */
  short:
    "KNC404 is a one-person creative technology studio from India. It designs and codes 3D websites, business sites and online stores, makes branding and video ads, and runs a shop for hacking and maker gadgets such as Flipper Zero, ESP32 and RP2040 tools.",
  facts: [
    { k: "Name", v: "KNC404, or just KNC" },
    { k: "Based in", v: "India, working with clients worldwide" },
    { k: "Websites", v: `from ${web.launch}, ready in 1 to 8 weeks` },
    { k: "Video ads", v: `from ${ad.banner}` },
    { k: "Shop", v: "Flipper Zero, ESP32 and RP2040 tools" },
    { k: "Contact", v: "WhatsApp, Instagram or email" },
  ],
  body: [
    "KNC404, or just KNC, is an independent creative developer from India. Every site, ad and identity on this page is designed and built by KNC: concept, 3D, motion, code and launch.",
    "The work sits where websites meet cinema: interfaces with depth, motion with intent, and pages people actually remember. Small businesses and creators get the kind of site usually reserved for big-agency budgets.",
  ],
  principles: [
    { k: "Honest", v: "No fake reviews, no stock testimonials, no invented numbers. What you see here is real work or clearly labelled." },
    { k: "Direct", v: "You talk to the person building your project, from the first message to launch day." },
    { k: "Built in code", v: "Custom 3D, motion and interfaces, not a template with a new logo." },
  ],
};

/** What KNC offers, in plain words. `from` links each service to a price where one exists. */
export const studioServices = [
  { id: "web", title: "3D & cinematic websites", text: "Scroll stories, WebGL heroes, motion and micro-interactions on a fast Next.js build.", from: packages[0].from },
  { id: "business", title: "Business websites", text: "Clear, fast, mobile-first sites that explain what you do and turn visitors into enquiries.", from: packages[0].from },
  { id: "store", title: "E-commerce", text: "Storefronts with product pages, carts and checkout, from WhatsApp ordering to full payment gateways.", from: storeFrom },
  { id: "app", title: "Web apps & AI tools", text: "Dashboards, internal tools and AI-assisted apps with auth, databases and APIs.", from: null },
  { id: "brand", title: "Branding & identity", text: "Logos, marks and motion rules that work on a favicon, a product box and a billboard.", from: null },
  { id: "ads", title: "Cinematic ads", text: "Vertical reels, 3D product ads and launch trailers made to stop the scroll.", from: Math.min(...adServices.map((a) => a.from)) },
];

export const processSteps = [
  { n: "01", title: "Consultation", text: "A short call or chat about your goals, audience, budget and deadline. Free, with no obligation." },
  { n: "02", title: "Planning", text: "A written scope: pages, features, timeline and price. Nothing starts until you approve it." },
  { n: "03", title: "Design", text: "Look and feel, layouts and motion direction. Your feedback is built in through the revision rounds." },
  { n: "04", title: "Development", text: "The build, with a private preview link so you can follow progress." },
  { n: "05", title: "Testing", text: "Phones, tablets and desktops; speed, links, forms and accessibility checks." },
  { n: "06", title: "Delivery", text: "Launch on your domain, a hand-over walkthrough, and support for the included period." },
];

/** Package comparison. Columns follow `packages` in site.ts (launch, studio, legendary). */
export const comparison: { row: string; values: [string, string, string] }[] = [
  { row: "Pages", values: ["1 long scroll page", "Up to 6 pages", "Custom"] },
  { row: "Motion & micro-interactions", values: ["✓", "✓", "✓"] },
  { row: "Custom 3D (WebGL)", values: ["—", "3D hero", "Full 3D world"] },
  { row: "Content you can edit (CMS)", values: ["—", "✓", "✓"] },
  { row: "Shop, booking or app features", values: ["—", "—", "✓"] },
  { row: "Mobile-first & SEO setup", values: ["✓", "✓", "✓"] },
  { row: "Design revision rounds", values: ["2", "3", "5"] },
  { row: "Delivery time", values: ["1–2 weeks", "3–4 weeks", "5–8 weeks"] },
  { row: "Support after launch", values: ["14 days", "30 days", "60 days"] },
];

export const terms = {
  payment: [
    "50% advance to book your slot and start work; 50% before launch and hand-over.",
    "Prices are in Indian rupees (₹). Payment by UPI or bank transfer; details are shared on your written quote.",
    "Domain, hosting, paid plugins and third-party services are billed at cost, only if you need them, and agreed in advance.",
  ],
  revisions: [
    "Each package includes a fixed number of design revision rounds (see the comparison table).",
    "One round is one consolidated list of changes, sent together.",
    "Extra rounds or changes outside the agreed scope are quoted before any work is done.",
  ],
  timelines: [
    "Timelines start once the advance is paid and your content (text, photos, logo) is received.",
    "Delays in feedback or content move the delivery date by the same amount.",
  ],
};

export const faq = [
  { q: "What is KNC404?", a: "KNC404 is a one-person creative technology studio from India. It designs and codes 3D websites, business sites and online stores, makes branding and video ads, and runs a shop for hacking and maker gadgets." },
  { q: "How much does a website cost?", a: `Packages start at ${web.launch} for a one-page cinematic site, ${web.studio} for a full multi-page 3D website and ${web.legendary} for a fully custom 3D experience. You get a fixed written quote before any work begins.` },
  { q: "Is there a discount for new customers?", a: `Yes. ${dealText.first} ${dealText.follow} ${dealText.both}` },
  { q: "How long does it take?", a: "Usually 1–2 weeks for Launch, 3–4 weeks for Studio and 5–8 weeks for Legendary, counted from the advance payment and receiving your content." },
  { q: "What do I need to provide?", a: "Your logo (if you have one), text about your business, photos or product images, and links to sites you like. If you don't have some of these, we can plan for them in the quote." },
  { q: "How does payment work?", a: "50% advance to start, 50% before launch. UPI and bank transfer are accepted. Full details are on your written quote." },
  { q: "Can I edit the website myself later?", a: "Yes on Studio and Legendary, which include a CMS for your content. On Launch, small text updates during the support period are included." },
  { q: "Do you work with clients outside India?", a: "Yes. Everything happens online over WhatsApp, Instagram or email, and calls can be scheduled across time zones." },
  { q: "Will my 3D website be slow on phones?", a: "Every build is tested on phones. 3D scenes are tuned for mobile, and the site still works if a device can't run WebGL." },
  { q: "Do you sell Flipper Zero and other hacking gadgets?", a: "Yes. The shop has Flipper Zero, LILYGO T-Embed CC1101, M5Stack Cardputer, USB Rubber Ducky and RP2040 boards, with prices in rupees. You order on WhatsApp, and availability and delivery time are confirmed there." },
  { q: "Who owns the website when it's finished?", a: "You do. Ownership of the final design and code passes to you once the final payment is made. See the Terms for details." },
  { q: "What if I want to cancel?", a: "See the Refund & Cancellation Policy. In short: cancel before design work starts and your advance is refunded in full." },
];

/** Inquiry form options. */
export const inquiryServices = [
  "3D / cinematic website",
  "Business website",
  "E-commerce store",
  "Web app / AI application",
  "Branding & identity",
  "Ad / video",
  "Product order (shop)",
  "Something else",
];
export const inquiryBudgets = ["Under ₹10,000", "₹10,000 – ₹15,000", "₹15,000 – ₹25,000", "₹25,000 – ₹50,000", "Above ₹50,000", "Not sure yet"];

export const legalUpdated = "27 December 2026";
