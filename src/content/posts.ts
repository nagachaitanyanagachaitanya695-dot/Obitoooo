export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  readingTime: string;
  tag: string;
  gradient: string;
  content: string[];
};

export const posts: Post[] = [
  {
    slug: "building-3d-websites-that-dont-lag",
    title: "Building 3D websites that don't lag",
    excerpt:
      "Real-time 3D in the browser is incredible — and easy to get wrong. Here's how we keep WebGL at a steady 60fps.",
    date: "2026-11-28",
    readingTime: "6 min",
    tag: "Engineering",
    gradient: "from-violet to-cyan",
    content: [
      "Three-dimensional experiences on the web used to be a novelty. Today they're a competitive advantage — when they're fast. A janky 3D hero is worse than no 3D at all.",
      "The first rule is to respect the GPU budget. Every draw call, every high-poly mesh, every full-screen shader pass costs frames. We profile early and often, and we set a hard performance target before we write a single line of scene code.",
      "Instancing is your friend. If you're rendering hundreds of similar objects, draw them in a single call. Keep geometry simple and let materials and lighting do the heavy lifting.",
      "Finally, always ship a graceful fallback. Detect device capability, cap the device pixel ratio, and honor prefers-reduced-motion. A beautiful experience that respects the user is the whole point.",
    ],
  },
  {
    slug: "motion-design-principles-for-the-web",
    title: "Motion design principles for the web",
    excerpt:
      "Animation isn't decoration — it's communication. A short field guide to motion that feels intentional.",
    date: "2026-11-14",
    readingTime: "5 min",
    tag: "Design",
    gradient: "from-magenta to-ember",
    content: [
      "Good motion answers a question the user didn't know they were asking: where did that come from, where is it going, and what matters right now.",
      "Timing is everything. Entrances should feel eager but not frantic — somewhere between 300 and 600 milliseconds for most UI. Easing curves matter more than duration; a well-tuned cubic-bezier reads as 'premium' without anyone knowing why.",
      "Choreograph, don't scatter. When several elements animate at once, stagger them. A small delay between items turns chaos into a sequence the eye can follow.",
      "And know when to stop. The best motion is often the motion you remove. If an animation doesn't clarify, delight, or guide, it's noise.",
    ],
  },
  {
    slug: "why-we-bet-on-nextjs",
    title: "Why we bet on Next.js",
    excerpt:
      "From static marketing sites to full products, one framework quietly does it all. Here's our take.",
    date: "2026-10-30",
    readingTime: "4 min",
    tag: "Engineering",
    gradient: "from-cyan to-violet",
    content: [
      "We've built on a lot of stacks. These days, most new projects start with Next.js — and it's not just hype.",
      "The App Router lets us mix static and dynamic rendering on a per-route basis, so a marketing page stays lightning fast while a dashboard stays fresh. Server Components cut the JavaScript we ship to the browser dramatically.",
      "Deployment is a non-event. Push to Git, get a preview URL, promote to production. That tight feedback loop changes how a team works.",
      "Is it the right tool for everything? No. But for content-driven sites and product front-ends with a 3D flourish, it's hard to beat.",
    ],
  },
  {
    slug: "a-brand-that-moves",
    title: "A brand that moves",
    excerpt:
      "Static logos are a snapshot. We design identities as living systems — here's what that means.",
    date: "2026-10-12",
    readingTime: "5 min",
    tag: "Branding",
    gradient: "from-ember to-magenta",
    content: [
      "A logo is no longer a single lockup on a business card. It's an avatar, a loading animation, a sound, a transition between screens.",
      "When we design an identity, we define how it behaves — how it enters, how it reacts, how it rests. Motion becomes part of the brand's voice.",
      "This approach pays off everywhere: social clips, product onboarding, event screens. The brand feels consistent because its behavior is consistent, not just its colors.",
      "The result is an identity that feels alive — unmistakably yours, on every surface.",
    ],
  },
];

export function getPost(slug: string) {
  return posts.find((p) => p.slug === slug);
}
