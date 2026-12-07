# obito.dev

Personal business site for **Obito**, a freelance developer building websites, web apps and 3D experiences.
Instagram: [@obito.dev_404](https://www.instagram.com/obito.dev_404/)

A dark, cinematic, scroll-driven WebGL experience.

## The experience

A cinematic scroll story over one continuous WebGL scene. Every 3D object is generated in code; there are no model or video files.

- **Hero: the katana.** A photoreal 3D katana with a steel blade, wavy hamon line, glowing red edge, iron guard and wrapped handle, lit by a custom red studio environment. It drifts in drifting mist and follows the cursor. On scroll it swings through a glowing slash arc, a red cut slices across the screen, and the hero splits apart.
- **CH.01 Manifesto.** A pinned sequence where each line takes over the screen, while the void eye opens out of the vortex.
- **CH.02 Work.** A 3D flythrough of project screens that bend and split into RGB with scroll speed.
- **CH.03 Shop ("The Armory").** Digital products (templates, kits, 3D heroes) on 3D-tilt cards, with a cart drawer.
- **CH.04 Ads for brands.** A looping cinematic showreel (reel, trailer, product spin) and ad services with "Order" buttons.
- **CH.05 Booking.** Pick a package, describe the project, and send the request.
- **CH.06 Terminal** and **CH.07 Contact.**

### How orders and bookings work

The site has no backend. Checkout and booking build a message, **copy it to the clipboard and open an Instagram DM** to @obito.dev_404 (Instagram can't prefill DM text). The visitor pastes and sends it, and you reply with payment details. To take real payments later, swap `sendViaInstagram` in `src/lib/cart.ts` for Stripe or Razorpay payment links.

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
- **`products`**, **`adServices`**, **`packages`**: shop items, ad services and booking packages. ⚠️ **Prices and items are placeholders.** Replace them with your real ones.
- **`currency`**: the price symbol (default `$`).
- **`manifesto`**: lines of the pinned manifesto. `accent` marks a word in red.
- **`projects`**: the Work screens (concept pieces for now).
- **`services`**, **`stack`**, **`processSteps`**: what the terminal prints.

Visual tuning:

- Colors and fonts: `src/app/globals.css` (`@theme`)
- Eye, vortex and particle shaders: `src/components/three/shaders.ts`
- 3D choreography (where the eye goes as you scroll): `src/components/three/Eye.tsx`
- Work flythrough: `src/components/three/WorkGallery.tsx`
- Katana (geometry, textures, lighting, swing): `src/components/three/Katana.tsx`

## Deploy

Zero-config on Vercel: import this repo, or run `vercel`.
