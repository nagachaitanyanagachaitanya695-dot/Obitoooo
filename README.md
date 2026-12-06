# obito.dev

Personal business site for **Obito**, a freelance developer building websites, web apps and 3D experiences.
Instagram: [@obito.dev_404](https://www.instagram.com/obito.dev_404/)

A dark, cinematic, scroll-driven WebGL experience.

## The experience

- **Preloader.** A counter runs while the 3D scene loads, then "eyelids" open on a red seam.
- **The Void Eye.** An original real-time 3D eye that follows the visitor's cursor. It has a glowing iris, rotating lens rings and wet highlights.
- **Scroll to awaken.** As you scroll, the iris morphs into a spiral, the camera rolls, and the eye gets pulled into a swirling vortex of particles. It then reappears at the screen edge and keeps watching, and returns centre-stage for the Contact section.
- **Film-grade post-processing.** Bloom, chromatic aberration that reacts to scroll speed, film grain and vignette.
- **Premium interactions.** Lenis smooth scrolling, a custom cursor with hover labels, magnetic buttons, letter-roll links, masked text reveals, a word-by-word scrubbed manifesto, a pinned sideways project gallery, and a velocity-reactive marquee.
- **Responsive.** It works on phones: fewer particles, a stacked gallery, a full-screen menu and native touch scrolling. It also respects `prefers-reduced-motion`.

## Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript), fully static |
| Styling | Tailwind CSS v4 |
| 3D | three.js · @react-three/fiber · @react-three/postprocessing · custom GLSL |
| Motion | GSAP + ScrollTrigger · Lenis |

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm run start
```

## Make it yours

Everything editable is in **`src/content/site.ts`**:

- **`avatar`**: your logo or profile photo. Put the image in `public/` (for example `public/avatar.jpg`) and set `avatar: "/avatar.jpg"`. Until then the site uses its built-in eye mark.
- **`email`**: set it to show an email link in Contact. It stays hidden while empty.
- **`projects`**: the "Work & Lab" cards are concept pieces for now. Replace them with your real projects.
- **`services`**, **`process`**, **`stack`**, **`tagline`**: all plain text.

Visual tuning:

- Colors and fonts: `src/app/globals.css` (`@theme`)
- Eye, vortex and particle shaders: `src/components/three/shaders.ts`
- 3D choreography (where the eye goes as you scroll): `src/components/three/Eye.tsx`

## Deploy

Zero-config on Vercel: import this repo, or run `vercel`.
