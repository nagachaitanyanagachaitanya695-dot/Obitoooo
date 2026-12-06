/**
 * All editable site content lives here.
 */

export const site = {
  name: "Obito",
  domain: "obito.dev",
  handle: "obito.dev_404",
  role: "Freelance Developer",
  tagline:
    "I design & build immersive websites, web apps and 3D experiences that make brands impossible to ignore.",

  // Your logo / profile picture. Drop the image into /public (e.g. public/avatar.jpg)
  // and set: avatar: "/avatar.jpg". Leave empty to use the built-in eye mark.
  avatar: "",

  // Contact email shown in the Contact section. Leave empty to hide it.
  email: "",

  instagram: "https://www.instagram.com/obito.dev_404/",
  instagramDM: "https://ig.me/m/obito.dev_404",
};

export const services = [
  {
    title: "Web Development",
    desc: "Blazing-fast, SEO-ready websites built with Next.js and React.",
    tags: ["Next.js", "React", "TypeScript"],
  },
  {
    title: "3D & WebGL",
    desc: "Immersive Three.js worlds, custom shaders and interactive scenes.",
    tags: ["Three.js", "GLSL", "R3F"],
  },
  {
    title: "UI / UX Design",
    desc: "Interfaces with intent, from wireframes to pixel-perfect design systems.",
    tags: ["Figma", "Prototyping", "Design Systems"],
  },
  {
    title: "Web Apps & SaaS",
    desc: "Full-stack products with dashboards, auth, databases and APIs.",
    tags: ["Node.js", "Databases", "APIs"],
  },
  {
    title: "E-commerce",
    desc: "Custom storefronts, checkout and payments, built to sell.",
    tags: ["Stores", "Payments", "CMS"],
  },
  {
    title: "Motion & Branding",
    desc: "Logos, identities and motion that make a brand unforgettable.",
    tags: ["Identity", "Animation", "GSAP"],
  },
];

/**
 * Concept pieces shown in "Selected Work".
 * Replace these with your real projects (title, category, year, link).
 */
export const projects = [
  { title: "Void Portal", category: "WebGL Experience", year: "2026", link: "" },
  { title: "Ember Store", category: "E-commerce", year: "2026", link: "" },
  { title: "Nightfall", category: "SaaS Dashboard", year: "2026", link: "" },
  { title: "Red Signal", category: "Brand & Motion", year: "2026", link: "" },
];

export const process = [
  {
    title: "Discover",
    desc: "We talk goals, audience and vision. I map out what success looks like before a single line of code.",
  },
  {
    title: "Design",
    desc: "Moodboards, wireframes and high-fidelity designs. Motion and 3D get planned from day one.",
  },
  {
    title: "Develop",
    desc: "Clean, fast, scalable code. Animations, 3D and integrations are built to run smoothly on every device.",
  },
  {
    title: "Launch & Beyond",
    desc: "Deploy, test, optimise. I stay on after launch for updates, fixes and growth.",
  },
];

export const stack = [
  "Next.js", "React", "TypeScript", "Three.js", "WebGL", "GSAP",
  "Node.js", "Tailwind", "Figma", "Blender", "Vercel", "MongoDB",
];
