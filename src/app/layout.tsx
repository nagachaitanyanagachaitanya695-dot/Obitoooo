import type { Metadata, Viewport } from "next";
import { Anton, Geist, Geist_Mono, Instrument_Serif, Noto_Serif_JP } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";
import { web } from "@/content/prices";
import { site } from "@/content/site";

const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton" });
const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const serif = Instrument_Serif({ weight: "400", style: ["normal", "italic"], subsets: ["latin"], variable: "--font-instrument" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
const notoJp = Noto_Serif_JP({
  weight: "900",
  subsets: ["latin"],
  variable: "--font-noto-jp",
  preload: false,
});

const TITLE = `${site.brand}: 3D Website Design Studio & Gadget Shop, India`;
const DESCRIPTION =
  `One-person studio from India: cinematic websites from ${web.launch}, online stores, branding and ads. Plus a shop for Flipper Zero, ESP32 and RP2040 gadgets.`;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: TITLE, template: `%s | ${site.brand}` },
  description: DESCRIPTION,
  applicationName: site.brand,
  keywords: ["creative developer", "3D website", "WebGL", "Three.js", "Next.js", "web design India", "e-commerce website", "branding", "video ads", "knc404"],
  authors: [{ name: site.brand, url: site.url }],
  creator: site.brand,
  // Codes that prove to Google and Bing who owns the site. They are public. A value set in Vercel wins
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || "1oTUYY-uIi6X7PU9vJb92Ka0LtMpEyTuxthMt5GHPbQ",
    ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
  },
  // Shared links show each page's own title and description
  openGraph: { type: "website", siteName: site.brand, locale: "en_IN" },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false, email: false },
};

export const viewport: Viewport = {
  themeColor: "#020103",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${anton.variable} ${geistSans.variable} ${geistMono.variable} ${notoJp.variable} ${serif.variable} antialiased`}
    >
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
