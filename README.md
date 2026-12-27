# knc404.com

The site of **KNC**, a one-person creative technology studio: cinematic 3D websites, e-commerce, branding and ads.
Live at [knc404.com](https://knc404.com) · Instagram [@obito.dev_404](https://www.instagram.com/obito.dev_404/)

## The experience

A cinematic scroll story over one continuous WebGL scene.

- **Hero: the blue katana in an endless castle.** Slabs of the castle slide past each other, runs of rooms roll out like piano keys, and hanging rooms travel and turn, all by themselves. Fire and water coil around the blade.
- **To play with.** A tap strikes: the room it hits spins with its doors open, a blow runs through the castle, lanterns change colour, parasols clap shut and the fire changes element. A sideways drag turns gravity. Paper cranes follow the pointer. On Android, tilting the phone looks around.
- **Scrolling** swings the sword and falls through the castle, past great painted doors.
- **Chapters:** manifesto, concepts flythrough, real projects, services, store, ads, about, process, pricing, booking, FAQ, terminal, contact.

The castle's models and their light are worked out in advance and live in `public/castle/<version>/`. Browsers keep those files for good, so a changed castle needs a new version folder (`AT` in `src/components/three/castle/kit.ts`).

### How orders and bookings work

Checkout builds a message and **opens WhatsApp with it already written**; an "Or via Instagram DM" button copies the same message. The booking form is saved in the site's own inbox (Postgres) and falls back to WhatsApp if that is unavailable. Email, WhatsApp and Instagram are set in `site` in `src/content/site.ts`.

## Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript), static pages and a few API routes |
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

- **`url`**, **`domain`**: the address used in links, previews and search engines.
- **`avatar`**: your logo or profile photo. Put the image in `public/` (for example `public/avatar.jpg`) and set `avatar: "/avatar.jpg"`. Until then the site uses its built-in eye mark.
- **`email`**: set it to show an email link in Contact. It stays hidden while empty.
- **`products`**, **`adServices`**, **`packages`**: store products, ad services and booking packages, priced in ₹. ⚠️ **Prices and items are placeholders.** Replace them with your real ones. For a product photo, put the image in `public/products/` and set `image: "/products/your-photo.jpg"`.
- **Contact:** every "Contact us" opens a picker (WhatsApp, Instagram, Email) that opens the app directly. The phone number and email are only used inside links, never shown as text.
- **`currency`**: the price symbol (`₹`).
- **`manifesto`**: lines of the pinned manifesto. `accent` marks a word in red.
- **`projects`**: the Work screens (concept pieces for now).
- **`services`**, **`stack`**, **`processSteps`**: what the terminal prints.

Visual tuning:

- Colors and fonts: `src/app/globals.css` (`@theme`)
- The castle: `src/components/three/castle/` (`plan.ts` where rooms stand, `life.ts` how they move by themselves, `paper.ts` cranes and parasols, `floor.ts`, `shader.ts` light and colour)
- Fire and water: `src/components/three/FireSlash.tsx`
- Eye and Work screen shaders: `src/components/three/shaders.ts`
- 3D choreography (where the eye goes as you scroll): `src/components/three/Eye.tsx`
- Work flythrough: `src/components/three/WorkGallery.tsx`
- Katana (geometry, textures, lighting, swing): `src/components/three/Katana.tsx`

## Deploy

Zero-config on Vercel: import this repo, or run `vercel`.
