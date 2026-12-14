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

export type Product = {
  id: string; name: string; kind: string; price: number; image: string; hue: number; badge?: string;
  /** Pick-one options (e.g. flash size); each becomes its own cart line with its own price. */
  variants?: { id: string; label: string; price: number }[];
  /** Optional detail block shown under "Details" on the card. */
  desc?: string; features?: string[]; specs?: [string, string][]; inBox?: string[]; options?: string; maker?: { name: string; url: string }; note?: string;
};

export const products: Product[] = [
  // Stocked from RDH Robotics (rdhrobotics.in), with the maker's agreement. Prices and details are theirs.
  {
    id: "tinny-hunter", name: "Tinny Hunter", kind: "2.4 GHz RF companion", price: 1634, image: "/products/tinny-hunter.jpg", hue: 8, badge: "New",
    desc: "Scan. Hop. Chat. Play. A pocket-sized 2.4 GHz RF research tool and robot eye companion, all in 48 × 40 × 22 mm.",
    features: [
      "Wi-Fi Hopper & BLE Sweeper: fast 2.4 GHz channel hopping (Wi-Fi 1-11, full-band CH 0-124) for authorized interference testing",
      "Wi-Fi Channel Analyzer: scans channels 1-13, live congestion graph on the OLED, recommends the cleanest channel",
      "2.4 GHz Drone Detector: live FHSS spectrum scanner (CH 10-74) with RF activity meter and LED alert",
      "P2P Radio Chat: text between two Tinny Hunters on CH 76, no pairing needed",
      "Animated Robot Eye Pet: blinks, gets sleepy after 15 s, deep sleep after 2 min, wakes with a startled look",
      "RGB Torch & Mood Lamp: 6 modes, including torch, warm amber, cyan, magenta, rainbow and SOS",
      "Built-in retro games: Orbital (Space Trash) and Pong 2.0 (Cyber Pong)",
    ],
    specs: [
      ["MCU", "MM32G0001 ARM Cortex-M0 @ 48 MHz"], ["RF module", "nRF24L01+ 2.4 GHz transceiver"], ["Display", '0.96" SSD1306 128×64 OLED'],
      ["Status LED", "WS2812B addressable RGB"], ["Input", "3 buttons (LEFT, RIGHT, SEL)"], ["Battery", "600 mAh 3.7 V Li-Po"],
      ["Charging", "USB Type-C built in"], ["Enclosure", "PETG 3D-printed case"], ["Size", "48 × 40 × 22 mm"], ["Sleep", "15 s sleepy mode + 2 min deep STOP"],
    ],
    inBox: ["Tinny Hunter, assembled and tested, in a PETG case", "600 mAh Li-Po installed, USB-C charging", "Quick-start reference card"],
    options: "Fully Assembled (PETG case)",
    maker: { name: "RDH Robotics", url: "https://rdhrobotics.in/products/tinny-hunter" },
    note: "For use only on networks and devices you own or have explicit written permission to test. Sold for educational and authorized RF research.",
  },
  {
    id: "usb-d-byte", name: "USB D-Byte", kind: "RP2040 USB dev board", price: 984, image: "/products/usb-d-byte.jpg", hue: 350,
    variants: [{ id: "4mb", label: "4 MB", price: 984 }, { id: "8mb", label: "8 MB", price: 1134 }, { id: "16mb", label: "16 MB", price: 1234 }],
    desc: "A thumb-drive-sized RP2040 development board for HID automation, embedded prototyping, learning and lab experiments. Plugs straight into USB-A and can act as a keyboard, mass storage or other HID device depending on the firmware you load.",
    features: [
      "Rapid microcontroller projects, classroom demos and compact automation tools",
      "Payload testing in authorized labs",
      "Easy to carry, reflash and reuse",
    ],
    specs: [
      ["Size", "47 × 18 × 8 mm"], ["Processor", "Dual-core 32-bit @ 133 MHz (RP2040)"], ["Storage", "SPI flash (4 / 8 / 16 MB options)"],
      ["Mode switch", "2-position (Attack & Setup)"], ["Connector", "USB-A plug"], ["Controls", "Reset & Boot buttons"],
    ],
    inBox: ["USB D-Byte board", "Quick-start reference for setup and flashing"],
    options: "Pick your flash size on the card: 4 MB ₹984, 8 MB ₹1,134, 16 MB ₹1,234.",
    maker: { name: "RDH Robotics", url: "https://rdhrobotics.in/products/usb-d-byte" },
    note: "Use only on systems you own or have permission to test. For education, research and authorized development.",
  },
  { id: "drop-01", name: "Drop 01", kind: "Limited release", price: 1134, image: "", hue: 0, badge: "New" },
  { id: "drop-02", name: "Drop 02", kind: "Limited release", price: 1634, image: "", hue: 18 },
  { id: "drop-03", name: "Drop 03", kind: "Limited release", price: 934, image: "", hue: 345 },
  { id: "drop-04", name: "Drop 04", kind: "Limited release", price: 2634, image: "", hue: 10, badge: "Bestseller" },
  { id: "drop-05", name: "Drop 05", kind: "Limited release", price: 1434, image: "", hue: 330 },
  { id: "drop-06", name: "Drop 06", kind: "Limited release", price: 734, image: "", hue: 25 },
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
