/**
 * All editable site content lives here.
 */

export const site = {
  name: "Obito",
  domain: "obito.dev",
  handle: "obito.dev_404",
  role: "Freelance Developer",
  tagline: "Freelance developer building websites, web apps and 3D experiences people actually remember.",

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
