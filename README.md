# obito.dev

Personal business site for **Obito**, a freelance developer building websites, web apps and 3D experiences.
Instagram: [@obito.dev_404](https://www.instagram.com/obito.dev_404/)

A dark, cinematic, scroll-driven WebGL experience.

## The experience

A scroll story in four chapters, played over one continuous WebGL scene.

- **Preloader.** A counter runs while the 3D scene loads, then "eyelids" open on a red seam.
- **Hero.** An original real-time 3D eye that follows the cursor, the OBITO.DEV wordmark, and a status line: *404 — boring websites not found*.
- **CH.01 Manifesto.** The screen pins while each line takes over in turn. Meanwhile the eye is pulled into a particle vortex, then reappears at the edge and keeps watching.
- **CH.02 Work.** A 3D flythrough. Each project is a floating screen in a tunnel that bends and splits into RGB with scroll speed. A sticky overlay names the screen in focus.
- **CH.03 Services.** An interactive terminal. It types out `whoami`, `ls services` and more on its own, and visitors can click a file or type commands (`help`).
- **CH.04 Contact.** The eye returns centre-stage: *Your website called. It's tired of being forgettable.* The "Summon me" button opens an Instagram DM.
- **Polish.** Bloom, chromatic aberration, film grain, Lenis smooth scroll, custom cursor, magnetic buttons, mobile layout, and `prefers-reduced-motion` support.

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
- **`manifesto`**: the lines of the pinned manifesto. `accent` marks a word to show in red.
- **`projects`**: the Work screens are concept pieces for now. Replace them with your real projects. Their mock screenshots are drawn in `src/components/three/screens.ts`.
- **`services`**, **`stack`**, **`processSteps`**: what the terminal prints.

Visual tuning:

- Colors and fonts: `src/app/globals.css` (`@theme`)
- Eye, vortex and particle shaders: `src/components/three/shaders.ts`
- 3D choreography (where the eye goes as you scroll): `src/components/three/Eye.tsx`
- Work flythrough: `src/components/three/WorkGallery.tsx`

## Deploy

Zero-config on Vercel: import this repo, or run `vercel`.
