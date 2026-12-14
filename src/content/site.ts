/**
 * All editable site content lives here.
 */

export const site = {
  name: "Obito",
  domain: "obito.dev",
  handle: "obito.dev_404",
  role: "Freelance Developer",
  tagline: "Cinematic 3D websites, cinematic ads and a store full of drops.",

  // Your logo / profile picture. Drop the image into /public (e.g. public/avatar.jpg)
  // and set: avatar: "/avatar.jpg". Leave empty to use the built-in eye mark.
  avatar: "",

  // Contact channels. These are only used as links (the "Contact us" picker, footer,
  // checkout); the number and address are never printed on the page.
  email: "nagachaitanyanagachaitanya695@gmail.com",
  // WhatsApp chat link (+91 90325 59532). Supports a prefilled message.
  whatsapp: "https://wa.me/919032559532",

  instagram: "https://www.instagram.com/obito.dev_404/",
  instagramDM: "https://ig.me/m/obito.dev_404",
};

/** Pinned manifesto: each line takes over the screen as you scroll. */
export const manifesto: { text: string; big?: boolean; accent?: string }[] = [
  { text: "Most websites are forgettable.", big: true },
  { text: "Same template. Same stock photos. Same “we’re passionate about innovation.”" },
  { text: "I’m Obito — the 404 in that system.", big: true, accent: "404" },
  { text: "I build websites with depth, motion and a pulse." },
  { text: "The kind people screenshot and send to friends.", big: true, accent: "screenshot" },
];

/**
 * Concept pieces shown in the 3D "Work" flythrough.
 * Replace with your real projects (title, category, year, desc, link).
 */
export const projects = [
  {
    title: "Void Portal",
    category: "WebGL Experience",
    year: "2026",
    desc: "A scroll-driven portal: shaders, particles and a camera that falls through the page.",
    link: "",
  },
  {
    title: "Ember Store",
    category: "E-commerce",
    year: "2026",
    desc: "A streetwear storefront with 3D product previews and a checkout that never gets in the way.",
    link: "",
  },
  {
    title: "Nightfall",
    category: "SaaS Dashboard",
    year: "2026",
    desc: "Analytics that read at a glance: live charts, dark UI, zero clutter.",
    link: "",
  },
  {
    title: "Red Signal",
    category: "Brand & Motion",
    year: "2026",
    desc: "A kinetic identity system: logo, type and motion rules that work on every screen.",
    link: "",
  },
];

/** Services, as files in the terminal. */
export const services = [
  {
    file: "web-development",
    title: "Web Development",
    desc: "Blazing-fast, SEO-ready websites built with Next.js and React.",
    tags: ["Next.js", "React", "TypeScript"],
  },
  {
    file: "3d-webgl",
    title: "3D & WebGL",
    desc: "Immersive Three.js worlds, custom shaders and interactive scenes, like this one.",
    tags: ["Three.js", "GLSL", "R3F"],
  },
  {
    file: "ui-ux-design",
    title: "UI / UX Design",
    desc: "Interfaces with intent, from wireframes to pixel-perfect design systems.",
    tags: ["Figma", "Prototyping", "Design Systems"],
  },
  {
    file: "web-apps-saas",
    title: "Web Apps & SaaS",
    desc: "Full-stack products with dashboards, auth, databases and APIs.",
    tags: ["Node.js", "Databases", "APIs"],
  },
  {
    file: "e-commerce",
    title: "E-commerce",
    desc: "Custom storefronts, checkout and payments, built to sell.",
    tags: ["Stores", "Payments", "CMS"],
  },
  {
    file: "motion-branding",
    title: "Motion & Branding",
    desc: "Logos, identities and motion that make a brand unforgettable.",
    tags: ["Identity", "Animation", "GSAP"],
  },
];

export const stack = [
  "Next.js", "React", "TypeScript", "Three.js", "WebGL", "GSAP",
  "Node.js", "Tailwind", "Figma", "Blender", "Vercel", "MongoDB",
];

export const processSteps = ["you DM me", "we plan it", "I design & build", "we launch"];

/* ------------------------------------------------------------------ *
 *  STORE — your business's products. THESE ARE PLACEHOLDERS:         *
 *  set each name, price (in rupees) and description, and add a photo *
 *  (put it in /public, e.g. public/products/drop-01.jpg, then set      *
 *  image: "/products/drop-01.jpg"). Without a photo a 3D box is shown. *
 * ------------------------------------------------------------------ */
export const currency = "₹";

export const products: { id: string; name: string; kind: string; price: number; image: string; hue: number; badge?: string }[] = [
  // Stocked from RDH Robotics (rdhrobotics.in). Prices are theirs; "USB D-Byte" is their starting price.
  { id: "tinny-hunter", name: "Tinny Hunter", kind: "2.4 GHz RF analyzer · by RDH Robotics", price: 1499, image: "", hue: 8, badge: "New" },
  { id: "usb-d-byte", name: "USB D-Byte", kind: "RP2040 USB board · from · by RDH Robotics", price: 849, image: "", hue: 350 },
  { id: "drop-01", name: "Drop 01", kind: "Limited release", price: 999, image: "", hue: 0, badge: "New" },
  { id: "drop-02", name: "Drop 02", kind: "Limited release", price: 1499, image: "", hue: 18 },
  { id: "drop-03", name: "Drop 03", kind: "Limited release", price: 799, image: "", hue: 345 },
  { id: "drop-04", name: "Drop 04", kind: "Limited release", price: 2499, image: "", hue: 10, badge: "Bestseller" },
  { id: "drop-05", name: "Drop 05", kind: "Limited release", price: 1299, image: "", hue: 330 },
  { id: "drop-06", name: "Drop 06", kind: "Limited release", price: 599, image: "", hue: 25 },
];

/* ------------------------------------------------------------------ *
 *  ADS — cinematic ads you make for brands (prices are placeholders) *
 * ------------------------------------------------------------------ */
export const adServices = [
  { id: "reel", title: "Reel & Shorts ads", format: "9:16 · 6–30s", desc: "Scroll-stopping vertical ads for Instagram, TikTok and YouTube Shorts.", from: 2999 },
  { id: "product", title: "3D product ads", format: "1:1 · 16:9", desc: "Your product rebuilt in 3D: spins, explodes, lands, with cinematic lighting.", from: 7999 },
  { id: "launch", title: "Launch trailers", format: "16:9 · 30–60s", desc: "A movie-style trailer for your app, store or brand launch.", from: 14999 },
  { id: "banner", title: "Motion banners", format: "Web · Social", desc: "Animated banners and hero loops that make your site and posts move.", from: 1999 },
];

/* ------------------------------------------------------------------ *
 *  BOOKING — website packages (prices are placeholders)              *
 * ------------------------------------------------------------------ */
export const packages = [
  {
    id: "launch",
    name: "Launch",
    tagline: "One cinematic page",
    from: 14999,
    time: "1–2 weeks",
    features: ["1-page scroll story", "Motion & micro-interactions", "Mobile-first, SEO-ready", "Contact / DM integration"],
  },
  {
    id: "studio",
    name: "Studio",
    tagline: "A full 3D website",
    from: 39999,
    time: "3–4 weeks",
    features: ["Up to 6 pages", "Custom 3D hero (WebGL)", "CMS so you can edit content", "Analytics & speed tuning"],
    featured: true,
  },
  {
    id: "legendary",
    name: "Legendary",
    tagline: "An experience like this one",
    from: 99999,
    time: "5–8 weeks",
    features: ["Fully custom 3D world", "Shaders, particles, scroll-driven camera", "Shop, booking or app features", "Priority support after launch"],
  },
];

export const projectTypes = ["Portfolio", "Business site", "Online store", "Landing page", "Web app", "Ad / video"];
export const timelines = ["ASAP", "Within a month", "1–3 months", "Just exploring"];
