# Obito brand ad (20 s, 9:16)

`obito_ad_9x16.mp4` is the finished ad. `composition/` is the Remotion source it was rendered from.

- Kinetic text over screenshots of the live site, original void-eye end card, no voice-over.
- Music: "Dark Trap" by APALONBeats (Pixabay Content License). The track is not stored here.
- The stills, music and fonts it loads (`stills/`, `music/`, `fonts/`) are not stored here either. To re-render, recreate them in a Remotion public dir and run
  `npx remotion render composition/index.ts ObitoAd out.mp4 --public-dir=<dir>`.
- This folder is excluded from the site's TypeScript build (`tsconfig.json`).
