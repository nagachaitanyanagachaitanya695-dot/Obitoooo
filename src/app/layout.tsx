import type { Metadata, Viewport } from "next";
import { Anton, Geist, Geist_Mono, Instrument_Serif, Noto_Serif_JP } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import Preloader from "@/components/Preloader";
import Cursor from "@/components/Cursor";
import Experience from "@/components/three/Experience";
import Nav from "@/components/Nav";
import CartDrawer from "@/components/CartDrawer";
import ContactSheet from "@/components/ContactSheet";
import RouteWatcher from "@/components/RouteWatcher";
import Footer from "@/components/sections/Footer";
import CinematicIntroLoader from "@/components/CinematicIntroLoader";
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

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://obito-dev.vercel.app";
const DESCRIPTION =
  "KNC is an independent creative technology studio: cinematic 3D websites, e-commerce, branding and scroll-stopping ads, designed and built by hand. Clear prices and fixed quotes.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${site.name} — Cinematic 3D Websites, E-commerce, Branding & Ads`, template: `%s · ${site.name}` },
  description: DESCRIPTION,
  applicationName: site.name,
  keywords: ["creative developer", "3D website", "WebGL", "Three.js", "Next.js", "web design India", "e-commerce website", "branding", "video ads", "knc.dev"],
  authors: [{ name: site.name, url: SITE_URL }],
  creator: site.name,
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_IN",
    title: `${site.name} — Cinematic 3D Websites, E-commerce, Branding & Ads`,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — Cinematic 3D Websites, E-commerce, Branding & Ads`,
    description: DESCRIPTION,
  },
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
        <CinematicIntroLoader />
        <SmoothScroll />
        <RouteWatcher />
        <Preloader />
        <Cursor />
        <Experience />
        <Nav />
        <div className="relative z-10">{children}</div>
        <Footer />
        <CartDrawer />
        <ContactSheet />
      </body>
    </html>
  );
}
