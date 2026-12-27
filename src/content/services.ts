import { ad, web } from "./prices";

/**
 * The service pages. HONESTY RULE: only facts that also stand in site.ts and studio.ts, or that
 * anyone can check on this site. No invented clients, numbers or results.
 */
export type Service = {
  slug: string;
  /** The matching card in `studioServices`, and the matching option in the booking form. */
  id: string;
  book: string;
  name: string;
  h1: string;
  title: string;
  description: string;
  /** The answer in the first paragraph: what it is, what it costs, how long it takes. */
  answer: string;
  parts: { h: string; p?: string[]; list?: string[] }[];
  prices: "packages" | "ads" | null;
  proof: { text: string; href: string; label: string };
  faq: { q: string; a: string }[];
};

export const servicePages: Service[] = [
  {
    slug: "3d-websites",
    id: "web",
    book: "3D / cinematic website",
    name: "3D websites",
    h1: "3D website design",
    title: `3D Website Design in India, from ${web.studio}`,
    description: `KNC404 designs and codes custom 3D websites. A site with its own 3D hero starts at ${web.studio} and takes 3 to 4 weeks, with a fixed quote and tests on real phone sizes.`,
    answer:
      `KNC404 designs and codes custom 3D websites for businesses and creators in India and worldwide. A site of up to 6 pages with its own 3D hero starts at ${web.studio} and takes 3 to 4 weeks. A full 3D world, like the castle behind this page, starts at ${web.legendary} and takes 5 to 8 weeks.`,
    parts: [
      {
        h: "What is a 3D website?",
        p: [
          "A 3D website draws real-time 3D scenes in the browser with WebGL instead of showing flat pictures or a video. Visitors can turn, tap and push what they see, and the scene reacts to scrolling. Nobody has to install anything.",
        ],
      },
      {
        h: "What you get",
        list: [
          "A 3D scene made for your brand, not a template",
          "Motion and small interactions that follow the scroll",
          "A mobile-first build with SEO set up",
          "Content you can edit yourself (Studio and Legendary)",
          "Your own domain, a hand-over walkthrough and support after launch",
        ],
      },
      {
        h: "When it is worth it, and when it is not",
        p: [
          "A 3D website fits when the first seconds matter: a product that looks good from every side, a launch, a portfolio, or a brand that wants to be remembered.",
          "If people only need your address, your opening hours and a form, a normal business website does the job for less.",
        ],
      },
      {
        h: "How it stays fast on phones",
        p: [
          "This site is the example. The castle's light is worked out in advance, so your phone doesn't have to do it. Phones load smaller files than computers: the castle's shapes and pictures are about 630 KB together. If a phone can't keep up, the scene draws less by itself and rebuilds the sharp edges afterwards. If a device can't show WebGL at all, the page still works.",
        ],
      },
    ],
    prices: "packages",
    proof: { text: "The site you are on is a 3D website built by KNC404, from the castle to the sword.", href: "/work/knc404", label: "Read how it was made" },
    faq: [
      { q: "How much does a 3D website cost in India?", a: `At KNC404 a website with a custom 3D hero starts at ${web.studio} and a full 3D world starts at ${web.legendary}. A one-page scroll story with motion but no custom 3D starts at ${web.launch}. You get a fixed written quote before any work begins.` },
      { q: "How long does a 3D website take?", a: "3 to 4 weeks for a site with a 3D hero and 5 to 8 weeks for a full 3D world, counted from the advance payment and receiving your content." },
      { q: "Will a 3D website be slow on phones?", a: "It doesn't have to be. Every build is tested on phone sizes, the 3D scenes are tuned for mobile, and the site still works if a device can't run WebGL." },
      { q: "Do I need my own 3D models?", a: "No. The 3D is made for you as part of the Studio and Legendary packages. If you have product photos or models, send them along." },
    ],
  },
  {
    slug: "business-websites",
    id: "business",
    book: "Business website",
    name: "Business websites",
    h1: "Business website design",
    title: `Business Website Design in India, from ${web.launch}`,
    description: `Fast, mobile-first business websites, designed and coded by hand. One page from ${web.launch} in 1 to 2 weeks, up to 6 pages from ${web.studio}, with a fixed written quote.`,
    answer:
      `KNC404 builds clear, fast, mobile-first websites for small businesses. A one-page site starts at ${web.launch} and takes 1 to 2 weeks. A site of up to 6 pages that you can edit yourself starts at ${web.studio} and takes 3 to 4 weeks.`,
    parts: [
      {
        h: "What a business website has to do",
        p: ["A visitor should find four things on the first screen: what you do, who it is for, what it costs or how to find out, and how to reach you. Everything else is there to back that up."],
      },
      {
        h: "What you get",
        list: [
          "A mobile-first design with motion, made for your business",
          "SEO set up: titles, descriptions, a sitemap and clean links",
          "Buttons that open WhatsApp, Instagram or email directly",
          "2 design revision rounds with Launch, 3 with Studio",
          "14 days of support after launch with Launch, 30 days with Studio",
        ],
      },
      {
        h: "What you need to bring",
        p: ["Your logo if you have one, a few lines about your business, photos or product images, and links to sites you like. If something is missing, it can be planned for in the quote."],
      },
      {
        h: "What costs extra",
        p: ["Domain, hosting, paid plugins and other services are billed at cost, only if you need them, and agreed in advance. Changes outside the agreed scope are quoted before any work is done."],
      },
    ],
    prices: "packages",
    proof: { text: "Every project shown on this site is real work, with what shipped and how it was built.", href: "/#projects", label: "See the projects" },
    faq: [
      { q: "How much does a business website cost in India?", a: `At KNC404 a one-page business website starts at ${web.launch} and a site of up to 6 pages starts at ${web.studio}. The price in your written quote is fixed.` },
      { q: "How do I pay for the website?", a: "50% in advance to start and 50% before launch, by UPI or bank transfer." },
      { q: "Can I change the text and photos myself later?", a: "Yes with Studio, which includes a CMS for your content. With Launch, small text updates during the 14-day support period are included." },
      { q: "Who owns the website when it is finished?", a: "You do. Ownership of the final design and code passes to you once the final payment is made." },
    ],
  },
  {
    slug: "ecommerce-websites",
    id: "store",
    book: "E-commerce store",
    name: "Online stores",
    h1: "Online store design",
    title: `E-commerce Website Design in India, from ${web.store}`,
    description: `Online stores with product pages, a cart and checkout, by WhatsApp order or a full payment gateway. From ${web.store} with a fixed written quote.`,
    answer:
      `KNC404 builds online stores with product pages, a cart and a checkout. Orders can arrive as a ready-written WhatsApp message or run through a full payment gateway. Stores start at ${web.store}, with a fixed written quote before any work begins.`,
    parts: [
      {
        h: "Two ways to take orders",
        list: [
          "WhatsApp ordering: the cart writes an itemised message with product, option, quantity, price and total, and the customer sends it to you. No payment gateway is needed. This site's own shop works this way.",
          "Payment gateway: customers pay on your site. You need an account with a payment provider, and the provider's charges are yours.",
        ],
      },
      {
        h: "What you get",
        list: [
          "Product pages with photos, specs, options and prices",
          "A cart that remembers what is in it",
          "Options such as size or bundle, each with its own price",
          "A layout made for phones first",
          "SEO set up, so each product can be found on its own",
        ],
      },
      {
        h: "What you need to bring",
        p: ["Your product list with names, prices, photos and options. If photos are missing, products can be shown as branded 3D boxes instead, as in this shop."],
      },
    ],
    prices: null,
    proof: { text: "The KNC store is a working example: options, a cart that keeps its contents, and orders by WhatsApp.", href: "/work/knc-store", label: "Read the case study" },
    faq: [
      { q: "How much does an e-commerce website cost in India?", a: `At KNC404 an online store starts at ${web.store}. The final price depends on the number of products, the checkout and any extra features, and is fixed in a written quote.` },
      { q: "Can customers order on WhatsApp?", a: "Yes. The cart writes the whole order into a WhatsApp message, so you receive the items, options, quantities and total in one go." },
      { q: "Do I need a payment gateway?", a: "Not to start. You can take orders on WhatsApp first and add online payments later." },
    ],
  },
  {
    slug: "video-ads",
    id: "ads",
    book: "Ad / video",
    name: "Video ads",
    h1: "Video ads & reels",
    title: `Video Ads, Reels & 3D Product Ads, from ${ad.reel}`,
    description: `Short video ads for brands: vertical reels from ${ad.reel}, 3D product ads from ${ad.product}, launch trailers from ${ad.launch} and motion banners from ${ad.banner}.`,
    answer:
      `KNC404 makes short video ads for brands: vertical reels from ${ad.reel}, 3D product ads from ${ad.product}, launch trailers from ${ad.launch} and motion banners from ${ad.banner}.`,
    parts: [
      {
        h: "Which one do you need?",
        list: [
          "Reel or Short (9:16, 6 to 30 seconds): for Instagram, TikTok and YouTube Shorts",
          "3D product ad (1:1 or 16:9): your product rebuilt in 3D, so it can spin, open up and land",
          "Launch trailer (16:9, 30 to 60 seconds): for an app, a store or a new brand",
          "Motion banner: a loop for your website or posts",
        ],
      },
      {
        h: "How an ad is made",
        p: [
          "First the script: a hook, a turn, proof and one clear call to action, each set to exact seconds. Then the footage is captured or built in 3D, cut to the beat, and rendered for the places it will run.",
        ],
      },
      {
        h: "What you need to bring",
        p: ["Your logo, the product or offer you want to show, and photos or screen recordings if you have them. One sentence on what people should do after watching helps most."],
      },
    ],
    prices: "ads",
    proof: { text: "Cut Through the Noise is KNC's own 20-second ad, built in code with Remotion.", href: "/work/cut-through-the-noise", label: "Watch it and read how it was made" },
    faq: [
      { q: "How much does a video ad cost in India?", a: `At KNC404 a vertical reel starts at ${ad.reel}, a 3D product ad at ${ad.product} and a launch trailer at ${ad.launch}. You get a fixed quote before work starts.` },
      { q: "Can you make a 3D ad from photos of my product?", a: "Yes. The product is rebuilt in 3D from your photos and details, then lit and animated." },
      { q: "Which size do I need for Instagram Reels?", a: "Vertical 9:16. The same format also fits YouTube Shorts and TikTok." },
    ],
  },
];
