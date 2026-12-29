/**
 * All editable site content lives here.
 */

export const site = {
  name: "KNC",
  domain: "knc404.com",
  /** Where the site lives. Links, previews and search engines all use this address. */
  url: "https://knc404.com",
  /** The name search engines and AI answers should use. "KNC" alone means many other things. */
  brand: "KNC404",
  /** When the words, prices or pages last changed: tells search engines what is new. */
  updated: "2026-12-28",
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
  { text: "I’m KNC — the 404 in that system.", big: true, accent: "404" },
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
  /** Who makes it, and in a few words what it is: used on the product's own page and in search results. */
  brand?: string; short: string;
  /** For something that can't be delivered yet: what is known about when. Shown wherever it is sold. */
  ships?: string;
  /** In the shop, but not offered to search engines and AI tools until the owner has confirmed the listing. */
  unlisted?: boolean;
  /** Pick-one options (e.g. flash size); each becomes its own cart line with its own price. */
  variants?: { id: string; label: string; price: number }[];
  variantLabel?: string;
  /** Optional detail block shown under "Details" on the card. */
  desc?: string; features?: string[]; specs?: [string, string][]; inBox?: string[]; options?: string; maker?: { name: string; url: string }; note?: string;
};

export const products: Product[] = [
  {
    id: "flipper-zero", name: "Flipper Zero", kind: "Layer ZERO · pocket multi-tool", price: 61200, image: "/products/flipper-zero.jpg", hue: 12,
    brand: "Flipper Devices", short: "a pocket multi-tool for Sub-GHz radio, RFID, NFC, infrared and GPIO",
    desc: "Layer ZERO: the offline security and hardware tool. A pocket-sized multi-tool that reads, emulates and analyses everyday radio, RFID, NFC and infrared signals, with a huge community app library and a companion mobile app.",
    features: [
      "Sub-GHz radio with a signal analyzer: capture, record and replay your own remotes and sensors (usable frequencies depend on your region)",
      "125 kHz RFID: read, save and emulate your own tags and fobs",
      "NFC: read and emulate your own cards and tags",
      "Infrared: learn and send IR codes, a universal remote in your pocket",
      "Bluetooth LE, plus a mobile app for Android and iOS",
      "GPIO header and UART bridge for hardware hacking, with a hardware analyzer view",
      "iButton / 1-Wire support",
      "USB HID emulation for keyboard-style automation scripts",
      "microSD card for apps, captures and files",
      "A large community app library (tens of thousands of apps are listed by the maker)",
    ],
    specs: [["Layer", "ZERO (offline tool)"], ["Radios", "Sub-GHz, 125 kHz RFID, NFC, Infrared, Bluetooth LE"], ["Wired", "GPIO, UART, iButton / 1-Wire, USB"], ["Storage", "microSD"], ["Apps", "Mobile app (Android, iOS) and community app library"], ["Display", "Built-in LCD with directional pad"]],
    inBox: ["Flipper Zero unit", "USB cable and quick-start (contents may vary by seller)"],
    options: "Availability and delivery time are confirmed on WhatsApp after you order.",
    note: "Independent reseller listing; brand and product names belong to their owners. Use only on networks, devices and systems you own or have written permission to test.",
  },
  {
    id: "flipper-one", name: "Flipper One", kind: "Layer ONE · network-connected Linux platform", price: 41976, image: "/products/flipper-one-clean.jpg", hue: 22, badge: "Coming 2027",
    brand: "Flipper Devices", short: "a pocket Linux computer with Wi-Fi 6E, two Ethernet ports and add-on 5G or SDR modules",
    ships: "Not shipping yet: Flipper Devices plans the first deliveries from July 2027.",
    variantLabel: "Bundle",
    variants: [
      { id: "base", label: "Base unit", price: 41976 },
      { id: "sdr", label: "SDR bundle", price: 54880 },
      { id: "retail", label: "Standard retail", price: 55894 },
      { id: "ultimate", label: "Ultimate bundle", price: 75157 },
    ],
    desc: "Layer ONE: the network-connected Linux platform. Where Flipper Zero (Layer ZERO) is an offline hardware tool, Flipper One is a pocket Linux computer with fast networking, built for networking, radio and hardware work. 5G and SDR radio are add-on modules, so they depend on the bundle.",
    features: [
      "Linux computer in your pocket: use it as a desktop or a TV media box",
      "Wi-Fi 6E and two Gigabit Ethernet ports",
      "Works as a router, a VPN device and a packet analyzer",
      "5G or LTE modem and SDR radio as add-on modules",
      "M.2 slot for add-on hardware, plus USB device emulation",
      "Can double as a power bank",
      "FlipCTL control tool and a GPIO header for your own electronics",
    ],
    specs: [["Layer", "ONE (network-connected Linux platform)"], ["OS", "Linux"], ["Networking", "Wi-Fi 6E, 2 × Gigabit Ethernet"], ["Add-on modules", "5G or LTE modem, SDR radio (depends on the bundle)"], ["Expansion", "M.2 slot, GPIO header"], ["Roles", "Router, VPN, packet analyzer, power bank, desktop, media box"]],
    inBox: ["Flipper One in the bundle you pick (base, SDR or ultimate: exact contents confirmed on WhatsApp)"],
    options: "Pick your bundle on the card. Availability and delivery time are confirmed on WhatsApp after you order.",
    note: "Independent reseller listing; brand and product names belong to their owners. Features are taken from the maker's Layer ONE overview and may change before release. Use only on networks, devices and systems you own or have written permission to test.",
  },
  // Stocked from RDH Robotics (rdhrobotics.in), with the maker's agreement. Prices and details are theirs.
  {
    id: "tinny-hunter", name: "Tinny Hunter", kind: "2.4 GHz RF companion", price: 2834, image: "/products/tinny-hunter.jpg", hue: 8, badge: "New",
    brand: "RDH Robotics", short: "a 2.4 GHz scanner with an OLED screen and a robot eye",
    desc: "Scan. Hop. Chat. Play. A pocket-sized 2.4 GHz RF research tool and robot eye companion, all in 48 × 40 × 22 mm.",
    features: [
      "Wi-Fi Hopper & BLE Sweeper: hops quickly across the 2.4 GHz channels (Wi-Fi 1-11, full-band CH 0-124)",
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
    id: "usb-d-byte", name: "USB D-Byte", kind: "RP2040 USB dev board", price: 2184, image: "/products/usb-d-byte.jpg", hue: 350,
    brand: "RDH Robotics", short: "a thumb-drive-sized RP2040 board for USB automation and learning",
    variantLabel: "Flash size",
    variants: [{ id: "4mb", label: "4 MB", price: 2184 }, { id: "8mb", label: "8 MB", price: 2334 }, { id: "16mb", label: "16 MB", price: 2434 }],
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
    options: "Pick your flash size on the card: 4 MB ₹2,184, 8 MB ₹2,334, 16 MB ₹2,434.",
    maker: { name: "RDH Robotics", url: "https://rdhrobotics.in/products/usb-d-byte" },
    note: "Use only on systems you own or have permission to test. For education, research and authorized development.",
  },
  {
    id: "t-embed-cc1101", name: "LILYGO T-Embed CC1101 Plus", kind: "ESP32-S3 wireless suite", price: 12499, image: "/products/t-embed-cc1101.jpg", hue: 348,
    brand: "LILYGO", short: "an ESP32-S3 wireless lab with Sub-GHz, 2.4 GHz, NFC and infrared",
    desc: "A compact all-in-one wireless lab built around the ESP32-S3. Wi-Fi and BLE sit alongside Sub-GHz, 2.4 GHz, NFC/RFID and infrared in a single desktop-and-pocket device with a rotary encoder and colour screen.",
    features: [
      "ESP32-S3 with Wi-Fi and Bluetooth LE",
      "CC1101 Sub-GHz transceiver",
      "nRF24L01 2.4 GHz module",
      "PN532 NFC/RFID reader",
      "IR transceiver",
      "Runs open-source security and radio firmware",
    ],
    specs: [["MCU", "ESP32-S3 (Wi-Fi / BLE)"], ["Sub-GHz", "CC1101 transceiver"], ["2.4 GHz", "nRF24L01"], ["NFC / RFID", "PN532"], ["Infrared", "IR transceiver"], ["Display", "1.9-inch IPS colour"], ["Input", "Rotary encoder"], ["Power", "Built-in 1300 mAh battery"]],
    inBox: ["T-Embed CC1101 Plus unit (contents may vary by seller)"],
    options: "Availability and delivery time are confirmed on WhatsApp after you order.",
    note: "Independent reseller listing; brand and product names belong to their owners. Use only on networks, devices and systems you own or have written permission to test.",
  },
  {
    id: "m5-cardputer", name: "M5Stack Cardputer Kit", kind: "ESP32-S3 pocket computer", price: 6060, image: "/products/m5-cardputer-clean.jpg", hue: 200,
    brand: "M5Stack", short: "a card-sized ESP32-S3 computer with a real 56-key keyboard",
    desc: "A credit-card-sized pocket computer built on the M5StampS3 (ESP32-S3), with a real 56-key QWERTY keyboard so you can type, code and run tools without a phone or laptop.",
    features: [
      "56-key physical QWERTY keyboard",
      "Wi-Fi and Bluetooth LE",
      "Infrared emitter",
      "microSD slot for payloads, logs and files",
      "Grove port for adding RF or sensor modules",
      "Runs community firmware and your own code",
    ],
    specs: [["MCU", "M5StampS3 (ESP32-S3)"], ["Keyboard", "56-key QWERTY"], ["Display", "1.14-inch screen"], ["Wireless", "Wi-Fi, BLE, IR emitter"], ["Storage", "microSD slot"], ["Expansion", "Grove port"], ["Battery", "1750 mAh (Adv version)"]],
    inBox: ["Cardputer kit with M5StampS3 (contents may vary by seller)"],
    options: "Availability and delivery time are confirmed on WhatsApp after you order.",
    note: "Independent reseller listing; brand and product names belong to their owners. Use only on networks, devices and systems you own or have written permission to test.",
  },
  {
    id: "hak5-rubber-ducky", name: "Hak5 USB Rubber Ducky", kind: "USB keystroke injector", price: 14699, image: "/products/hak5-rubber-ducky.jpg", hue: 30,
    brand: "Hak5", short: "a USB keystroke injection tool scripted with DuckyScript",
    desc: "The well-known keystroke-injection tool. It looks like an ordinary flash drive but types a prepared script into the computer it is plugged into, which makes it a staple for IT and security teams testing endpoint controls and automating repetitive input.",
    features: [
      "Presents itself as a USB keyboard (HID)",
      "Scripted with DuckyScript, a simple readable language",
      "Fast, repeatable payloads for authorized testing and automation",
      "Flash-drive form factor, easy to carry",
    ],
    specs: [["Type", "USB HID keystroke injector"], ["Scripting", "DuckyScript"], ["Form factor", "Flash-drive style"], ["Maker", "Hak5"]],
    inBox: ["USB Rubber Ducky (contents may vary by seller)"],
    options: "Imported item. Availability and delivery time are confirmed on WhatsApp after you order.",
    note: "Independent reseller listing; brand and product names belong to their owners. Use only on networks, devices and systems you own or have written permission to test.",
  },
  {
    id: "rp2040-usb-dongle", name: "Waveshare RP2040-One (4 MB)", kind: "RP2040 USB board", price: 1799, image: "/products/rp2040-usb-dongle.jpg", hue: 340,
    brand: "Waveshare", short: "a small USB-A RP2040 board for CircuitPython, MicroPython or C",
    desc: "A small, low-cost USB-A board that uses the same RP2040 chip as the USB D-Byte. It is a bare board, so you flash open-source CircuitPython or Pico-Ducky firmware yourself and it acts as a keyboard or mouse automation tool.",
    features: [
      "Dual-core Arm Cortex-M0+ RP2040 at up to 133 MHz",
      "Program with CircuitPython, MicroPython or C/C++",
      "Works with open-source Pico-Ducky style HID firmware",
      "Great for learning, prototypes and cheap automation",
    ],
    specs: [["Chip", "RP2040 (dual-core Arm Cortex-M0+)"], ["Firmware", "CircuitPython, Pico-Ducky, MicroPython"], ["Model", "Waveshare RP2040-One"], ["Flash", "4 MB"], ["Connector", "USB-A"]],
    inBox: ["Waveshare RP2040-One board (bare, flash your own firmware)"],
    options: "Availability and delivery time are confirmed on WhatsApp after you order.",
    note: "Independent reseller listing; brand and product names belong to their owners. Use only on networks, devices and systems you own or have written permission to test.",
  },
  {
    id: "digispark-attiny85", name: "Digispark ATtiny85", kind: "Tiny USB dev board", price: 1479, image: "/products/digispark-attiny85.jpg", hue: 60,
    short: "a tiny, very low-cost USB board programmed from the Arduino IDE",
    desc: "An ultra-compact, very low-cost microcontroller board that plugs straight into USB. A long-time favourite for simple Arduino-based USB HID scripting and macro automation.",
    features: [
      "ATtiny85 8-bit AVR microcontroller",
      "Programmed from the Arduino IDE",
      "Simple keyboard-macro and automation projects",
      "Tiny size, a few spare I/O pins for sensors and LEDs",
    ],
    specs: [["MCU", "ATtiny85 (8-bit AVR)"], ["Programming", "Arduino IDE"], ["Connector", "USB-A plug"], ["Memory", "Roughly 6 KB usable program space"]],
    inBox: ["Digispark ATtiny85 board"],
    options: "Availability and delivery time are confirmed on WhatsApp after you order.",
    note: "Independent reseller listing; brand and product names belong to their owners. Use only on networks, devices and systems you own or have written permission to test.",
  },
];

/* ------------------------------------------------------------------ *
 *  ADS — cinematic ads you make for brands (prices are placeholders) *
 * ------------------------------------------------------------------ */
export const adServices = [
  { id: "reel", title: "Reel & Shorts ads", format: "9:16 · 6–30s", desc: "Scroll-stopping vertical ads for Instagram, TikTok and YouTube Shorts.", from: 1499 },
  { id: "product", title: "3D product ads", format: "1:1 · 16:9", desc: "Your product rebuilt in 3D: spins, explodes, lands, with cinematic lighting.", from: 3999 },
  { id: "launch", title: "Launch trailers", format: "16:9 · 30–60s", desc: "A movie-style trailer for your app, store or brand launch.", from: 6999 },
  { id: "banner", title: "Motion banners", format: "Web · Social", desc: "Animated banners and hero loops that make your site and posts move.", from: 999 },
];

/* ------------------------------------------------------------------ *
 *  BOOKING — website packages (prices are placeholders)              *
 * ------------------------------------------------------------------ */
export const packages = [
  {
    id: "launch",
    name: "Launch",
    tagline: "One cinematic page",
    from: 7999,
    time: "1–2 weeks",
    features: ["1-page scroll story", "Motion & micro-interactions", "Mobile-first, SEO-ready", "Contact / DM integration"],
  },
  {
    id: "studio",
    name: "Studio",
    tagline: "A full 3D website",
    from: 13999,
    time: "3–4 weeks",
    features: ["Up to 6 pages", "Custom 3D hero (WebGL)", "CMS so you can edit content", "Analytics & speed tuning"],
    featured: true,
  },
  {
    id: "legendary",
    name: "Legendary",
    tagline: "An experience like this one",
    from: 19999,
    time: "5–8 weeks",
    features: ["Fully custom 3D world", "Shaders, particles, scroll-driven camera", "Shop, booking or app features", "Priority support after launch"],
  },
];

/** Where an online store starts: it has no package of its own. */
export const storeFrom = 14999;

export const projectTypes = ["Portfolio", "Business site", "Online store", "Landing page", "Web app", "Ad / video"];
export const timelines = ["ASAP", "Within a month", "1–3 months", "Just exploring"];
