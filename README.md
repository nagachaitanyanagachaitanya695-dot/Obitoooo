# Obitoooo

An immersive **3D digital studio** website built with Next.js, React Three Fiber, and Motion.

🔮 Dark, neon-accented design · real-time WebGL hero · scroll-driven animations · fully responsive.

## Features

- **Animated 3D hero** — a morphing distorted mesh with orbiting neon rings, sparkles, and cursor parallax (React Three Fiber + drei).
- **Motion everywhere** — scroll-reveal sections, animated navbar, magnetic buttons, page transitions (Motion / Framer Motion).
- **Multi-page** — Home (landing), About (studio + portfolio + team), Blog (list + article pages), Contact (interactive form).
- **Fast & static** — every page is prerendered; the 3D canvas loads client-side only.
- **Themeable** — all colors and fonts live as CSS tokens in `src/app/globals.css`.

## Tech stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript) |
| Styling | Tailwind CSS v4 |
| 3D | three · @react-three/fiber · @react-three/drei |
| Motion | motion (Framer Motion) |

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
```

Build for production:

```bash
npm run build
npm run start
```

## Project structure

```
src/
  app/
    layout.tsx          # root layout, navbar/footer, backgrounds
    page.tsx            # home / landing
    about/page.tsx      # studio, portfolio, team
    blog/page.tsx       # blog index
    blog/[slug]/page.tsx# blog article
    contact/page.tsx    # interactive contact form
    globals.css         # theme tokens + utilities
  components/
    Navbar.tsx  Footer.tsx
    three/              # Scene (Canvas) + Hero3D loader
    ui/                 # Reveal, MagneticButton
  content/
    site.ts  posts.ts   # editable data for pages & posts
```

## Customizing

- **Brand colors / fonts** → `src/app/globals.css` (`@theme` block).
- **Projects, services, stats, testimonials** → `src/content/site.ts`.
- **Blog posts** → `src/content/posts.ts`.
- **The 3D scene** → `src/components/three/Scene.tsx`.

## Deploy

Deploys to [Vercel](https://vercel.com) with zero config — push this repo and import it, or run `vercel`.

The contact form is a front-end demo. To receive real submissions, wire the
`handleSubmit` in `src/app/contact/page.tsx` to an API route or a service like Resend.
