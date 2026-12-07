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

export const metadata: Metadata = {
  title: `${site.name} — Cinematic 3D Websites, Ads & Store`,
  description: site.tagline,
  keywords: ["developer", "web developer", "3D website", "WebGL", "Next.js", "freelance", "obito.dev"],
  openGraph: {
    title: `${site.name} — Developer`,
    description: site.tagline,
    type: "website",
  },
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
        <SmoothScroll />
        <Preloader />
        <Cursor />
        <Experience />
        <Nav />
        <div className="relative z-10">{children}</div>
        <CartDrawer />
        <ContactSheet />
      </body>
    </html>
  );
}
