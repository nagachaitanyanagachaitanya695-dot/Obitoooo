import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Obitoooo — Immersive Digital Studio",
    template: "%s · Obitoooo",
  },
  description:
    "Obitoooo is a creative studio crafting immersive 3D websites, bold brands, and products that move. Design, build, launch.",
  keywords: ["3D website", "creative studio", "web design", "Next.js", "WebGL", "Obitoooo"],
  openGraph: {
    title: "Obitoooo — Immersive Digital Studio",
    description: "Immersive 3D websites, bold brands, and products that move.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <div className="aurora" aria-hidden />
        <div className="grid-overlay" aria-hidden />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
