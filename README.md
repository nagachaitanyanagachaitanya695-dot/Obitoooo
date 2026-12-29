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

## Pages and search engines

| Address | What it is |
|---|---|
| `/` | the experience. The intro plays only when a visit starts here |
| `/store` | everything for sale in one cart: websites, ads, combos, gadgets (`src/content/store.ts`) |
| `/shop`, `/shop/<product>` | the gadgets, made from `products` in `src/content/site.ts` |
| `/services/<service>` | texts in `src/content/services.ts` |
| `/work/<project>` | case studies from `src/content/studio.ts` |
| `/<any page>.md`, `/llms.txt`, `/sitemap.md` | the same pages as plain text for AI assistants (`src/lib/markdown.ts`) |
| `/sitemap.xml`, `/robots.txt` | for search engines |

- **Changed a price, a text or a product?** Also set `updated` in `src/content/site.ts` to today, so search engines know.
- **A product that can't be delivered yet:** give it `ships: "…"`. **A product that shouldn't appear in Google yet:** `unlisted: true`.
- **Google Search Console or Bing:** a DNS record at the domain provider is the simplest proof. Or put the code in the Vercel variable `GOOGLE_SITE_VERIFICATION` or `BING_SITE_VERIFICATION` and redeploy.
- **Tell Bing and others about new pages:** `node scripts/indexnow.mjs` (Google uses the sitemap instead).

## The store

- `src/content/store.ts` puts websites (`packages`), ads (`adServices`), gadgets (`products`) and combos on one shelf. Prices come from `site.ts`, so change them there.
- **Prices of websites and ads** stand in `packages`, `storeFrom` and `adServices` in `src/content/site.ts`. Every sentence that names one takes it from there (`src/content/prices.ts`).
- **The offers** (New Year percent for everybody; 10% for Instagram followers; free ads or money off on the first order) stand in `src/content/deals.ts`. Cart, order message, questions, terms and search texts follow. Offers count for websites, ads and their combos; `gadgets: true` adds the gadgets.
- **New Year** ends by itself at the end of the day `newYear.until` (Indian time): banner, snow, Santa and prices go back to normal, in open pages at once and in the ready-made ones within the hour (`revalidate` in `src/app/(site)/layout.tsx`). `percent: 0` ends it earlier. Everything festive lives in `src/components/festive/` and `public/newyear/`; all pictures are our own 3D renders. The golden "10% off" is part of its picture: with another number the card writes it with normal letters.
- **A combo** costs what its parts cost. To give a discount, set `comboSaving` to a percentage: the old price then shows crossed out.
- A new combo is one line in `combos`, plus a picture in `public/store/`.

## Fast on every phone

- **The 3D scene looks after itself** (`src/components/three/quality.ts`): it watches how long pictures take and why. Too many pixels: it draws fewer, and `finish.ts` rebuilds the full sharpness of the screen from them. A slow processor: it draws fewer pictures a second, evenly, and stays sharp. Behind the open menu or cart hardly anything is drawn.
- **Small animations stay cheap**: endless ones move only `transform` and `opacity`, which the graphics chip does alone, and `src/components/Loops.tsx` pauses every one that nobody can see. Changing colours, shadows or backgrounds all the time makes phones repaint the page for every frame.
- **Server cache** (`src/lib/server/cache.ts`): Redis when it is connected, Vercel's cache otherwise. To connect Redis: Vercel → project → Storage → Upstash for Redis → Create → Connect, then redeploy. `/api/health` and the console show which one is in use.

## Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript), static pages and a few API routes |
| Styling | Tailwind CSS v4 |
| 3D | three.js · @react-three/fiber · custom GLSL |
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

## Guides

`src/content/guides.ts` holds the pages under `/guides`: one question people search for, answered in full. A new entry there is a new page; sitemap, text version and links from service and product pages follow. Only facts that can be checked, no invented numbers.

## Sound

`src/lib/sound.ts` plays our own sounds from `public/sound/2/`: the boom under the intro, the castle's music and the sword. They were made with code (`scripts/sound/`), without samples, so the rights are ours. They start by themselves where the browser allows it, otherwise with the visitor's first touch; there is no button. A changed sound gets a new folder number, because the files are cached for good.

## The door

A first visit to the home page starts with `src/components/Door.tsx`: only the boy, on black. He points at a red eye, and the eye is the button (a press anywhere counts). Then the light on him goes out, the eye shuts and the intro starts with sound; after `DOOR_MS` (`src/lib/state.ts`) it opens by itself. Nothing is scaled up, so all of it stays sharp. The door is part of the page as the server sends it, so it stands there at the first paint; `DOOR_SCRIPT` hides it from who has already seen the intro in this tab and keeps a press that comes before React does.

He comes from the owner's own picture (`scripts/door/`, files in `public/door/3/`; a changed file needs a new folder number):

- `up.py` sharpens the picture, `cut.py` cuts out what is drawn (ToonOut, MIT), `boy.py` keeps only him
- `hand.py`, `one.py`: the pointing glove, an open 3D hand (WebXR input profiles, MIT) posed and rendered in Blender
- `gloss.py`, `eye.py`: the eye, KNC404's own design: four blades and a dial, gloss from Blender
- `comp.py`, `parts.py`, `film.py`, `encode.sh`: light, wind and the five-second film that runs into its own start


## The castle's shine, moods and music

- `public/castle/1/shine.webp` is a look all round between lamp-lit rooms, rendered in Blender. Wood, lacquer and gold reflect it (`shine` in `castle/shader.ts`), and the painted wood gets relief from its own picture.
- The castle has six moods that take turns (`Life` in `castle/life.ts`), and seven ways to turn the view when nobody touches it (`TURNS` in `castle/Castle.tsx`).
- Music: `scripts/sound/night.py` makes `public/sound/3/castle.mp3`: 80 seconds, with a second more on both ends for the loop.
