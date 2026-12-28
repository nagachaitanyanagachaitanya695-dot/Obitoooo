import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";
const onVercel = Boolean(process.env.VERCEL);

/**
 * What the browser may load on public pages: only this site's own files.
 * Inline scripts stay allowed because these pages are pre-built and served from the CDN, where a
 * per-visitor nonce isn't possible. The private console has a stricter policy (src/proxy.ts).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(onVercel ? ["upgrade-insecure-requests"] : []),
].join("; ");

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"], minimumCacheTTL: 60 * 60 * 24 * 31 },
  async redirects() {
    return [{ source: "/work/knc-dev", destination: "/work/knc404", permanent: true }];
  },
  /** Every page also exists as plain text: /shop/flipper-zero.md */
  async rewrites() {
    return [{ source: "/:path*\\.md", destination: "/md/:path*" }];
  },
  async headers() {
    // Kept for a day, then refreshed in the background while the old copy shows instantly
    const media = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" }];
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        ],
      },
      // Never changes: a new castle gets a new folder
      { source: "/castle/:version/:file", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/door/:version/:file", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/sound/:version/:file", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/ads/:file*", headers: media },
      { source: "/products/:file*", headers: media },
      { source: "/newyear/:file*", headers: media },
      { source: "/shop/share/:file*", headers: media },
      { source: "/store/:file(.+\\.webp)", headers: media },
      { source: "/work/:file(.+\\.(?:jpg|png|webp|avif|mp4))", headers: media },
    ];
  },
};

export default nextConfig;
