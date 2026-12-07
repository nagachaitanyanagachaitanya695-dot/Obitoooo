/**
 * All editable site content lives here.
 */

export const site = {
  name: "Obito",
  domain: "obito.dev",
  handle: "obito.dev_404",
  role: "Freelance Developer",
  tagline: "Cinematic 3D websites, ready-made templates and ads that stop the scroll.",

  // Your logo / profile picture. Drop the image into /public (e.g. public/avatar.jpg)
  // and set: avatar: "/avatar.jpg". Leave empty to use the built-in eye mark.
  avatar: "",

  // Contact email shown in the Contact section. Leave empty to hide it.
  email: "",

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
 *  SHOP — digital products. PRICES AND ITEMS ARE PLACEHOLDERS:        *
 *  replace them with your real products before promoting the shop.   *
 * ------------------------------------------------------------------ */
export const currency = "$";

export const products = [
  { id: "void-hero", name: "Void Hero", kind: "3D hero section", price: 49, tags: ["Next.js", "Three.js", "GLSL"], art: 0, badge: "Bestseller" },
  { id: "katana-landing", name: "Katana", kind: "Cinematic landing page", price: 79, tags: ["Scroll story", "GSAP", "3D"], art: 1, badge: "New" },
  { id: "ember-store", name: "Ember Store", kind: "E-commerce template", price: 99, tags: ["Cart", "Product 3D", "Checkout UI"], art: 2 },
  { id: "nightfall-kit", name: "Nightfall", kind: "Dashboard UI kit", price: 59, tags: ["Figma", "React", "Charts"], art: 3 },
  { id: "motion-pack", name: "Motion Pack", kind: "30 scroll animations", price: 29, tags: ["GSAP", "Lenis", "Copy-paste"], art: 4 },
  { id: "folio-3d", name: "Folio 3D", kind: "Portfolio template", price: 89, tags: ["WebGL", "CMS-ready", "SEO"], art: 5 },
];

/* ------------------------------------------------------------------ *
 *  ADS — cinematic ads you make for brands (prices are placeholders) *
 * ------------------------------------------------------------------ */
export const adServices = [
  { id: "reel", title: "Reel & Shorts ads", format: "9:16 · 6–30s", desc: "Scroll-stopping vertical ads for Instagram, TikTok and YouTube Shorts.", from: 149 },
  { id: "product", title: "3D product ads", format: "1:1 · 16:9", desc: "Your product rebuilt in 3D: spins, explodes, lands, with cinematic lighting.", from: 299 },
  { id: "launch", title: "Launch trailers", format: "16:9 · 30–60s", desc: "A movie-style trailer for your app, store or brand launch.", from: 499 },
  { id: "banner", title: "Motion banners", format: "Web · Social", desc: "Animated banners and hero loops that make your site and posts move.", from: 99 },
];

/* ------------------------------------------------------------------ *
 *  BOOKING — website packages (prices are placeholders)              *
 * ------------------------------------------------------------------ */
export const packages = [
  {
    id: "launch",
    name: "Launch",
    tagline: "One cinematic page",
    from: 499,
    time: "1–2 weeks",
    features: ["1-page scroll story", "Motion & micro-interactions", "Mobile-first, SEO-ready", "Contact / DM integration"],
  },
  {
    id: "studio",
    name: "Studio",
    tagline: "A full 3D website",
    from: 1499,
    time: "3–4 weeks",
    features: ["Up to 6 pages", "Custom 3D hero (WebGL)", "CMS so you can edit content", "Analytics & speed tuning"],
    featured: true,
  },
  {
    id: "legendary",
    name: "Legendary",
    tagline: "An experience like this one",
    from: 3999,
    time: "5–8 weeks",
    features: ["Fully custom 3D world", "Shaders, particles, scroll-driven camera", "Shop, booking or app features", "Priority support after launch"],
  },
];

export const projectTypes = ["Portfolio", "Business site", "Online store", "Landing page", "Web app", "Ad / video"];
export const timelines = ["ASAP", "Within a month", "1–3 months", "Just exploring"];
