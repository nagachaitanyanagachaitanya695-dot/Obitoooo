export const services = [
  {
    title: "3D & WebGL",
    desc: "Real-time 3D, shaders, and interactive scenes that run buttery-smooth in the browser.",
    icon: "◈",
    tags: ["Three.js", "R3F", "GLSL"],
  },
  {
    title: "Brand & Identity",
    desc: "Distinct visual systems — logos, type, color, motion — that make you unmistakable.",
    icon: "✦",
    tags: ["Identity", "Design System", "Motion"],
  },
  {
    title: "Product Design",
    desc: "End-to-end UX/UI for web apps and platforms, from wireframe to shipped product.",
    icon: "❖",
    tags: ["UX", "UI", "Prototyping"],
  },
  {
    title: "Web Development",
    desc: "Fast, accessible, SEO-ready sites on modern stacks like Next.js and Vercel.",
    icon: "⬡",
    tags: ["Next.js", "TypeScript", "Vercel"],
  },
];

export const stats = [
  { value: "120+", label: "Projects shipped" },
  { value: "40+", label: "Happy clients" },
  { value: "15", label: "Design awards" },
  { value: "60fps", label: "Everything we build" },
];

export const process = [
  { step: "01", title: "Discover", desc: "We dig into your goals, users, and brand to define what success looks like." },
  { step: "02", title: "Design", desc: "Concepts, systems, and prototypes — refined until the vision clicks." },
  { step: "03", title: "Build", desc: "Production engineering with motion, 3D, and performance baked in." },
  { step: "04", title: "Launch", desc: "Ship, measure, iterate. We stay close long after go-live." },
];

export type Project = {
  slug: string;
  title: string;
  category: string;
  year: string;
  blurb: string;
  gradient: string;
};

export const projects: Project[] = [
  {
    slug: "nebula-commerce",
    title: "Nebula Commerce",
    category: "3D Storefront",
    year: "2026",
    blurb: "An immersive product configurator with real-time 3D and instant checkout.",
    gradient: "from-violet to-cyan",
  },
  {
    slug: "pulse-brand",
    title: "Pulse",
    category: "Brand System",
    year: "2026",
    blurb: "A kinetic identity for a music-tech startup, built to move across every surface.",
    gradient: "from-magenta to-ember",
  },
  {
    slug: "orbit-dashboard",
    title: "Orbit",
    category: "Product Design",
    year: "2025",
    blurb: "A data platform dashboard that turns complexity into clarity.",
    gradient: "from-cyan to-violet",
  },
  {
    slug: "monolith-site",
    title: "Monolith",
    category: "WebGL Site",
    year: "2025",
    blurb: "An award-winning scrollytelling experience for an architecture firm.",
    gradient: "from-ember to-magenta",
  },
];

export const testimonials = [
  {
    quote:
      "Obitoooo turned our launch into an event. The 3D experience had people sharing it everywhere.",
    name: "Aria Novak",
    role: "CMO, Nebula",
  },
  {
    quote:
      "Fast, thoughtful, and genuinely creative. The best studio we've worked with.",
    name: "Devon Park",
    role: "Founder, Pulse",
  },
  {
    quote:
      "They sweat the details others skip — performance, accessibility, motion. Flawless.",
    name: "Lina Osei",
    role: "Head of Product, Orbit",
  },
];
