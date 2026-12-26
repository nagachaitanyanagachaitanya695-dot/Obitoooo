import type { Metadata } from "next";
import Link from "next/link";
import SiteChrome from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "404 — Page not found",
  robots: { index: false },
};

/** The one 404 that is on purpose: on brand, with a clear way back. */
export default function NotFound() {
  return (
    <SiteChrome>
    <main id="main" className="relative flex min-h-[100svh] flex-col items-center justify-center px-5 py-32 text-center">
      <div className="reveal flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-bone/85">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blood shadow-[0_0_10px_#ff2b3f]" />
        status: <span className="text-blood">404</span> — page not found
      </div>
      <h1 className="reveal mt-8 font-display text-[clamp(4rem,16vw,14rem)] uppercase leading-[0.85]" style={{ animationDelay: "100ms" }}>
        Lost in
        <span className="block font-serif normal-case italic text-gradient -ml-[0.1em] pl-[0.1em] pr-[0.08em]">the void.</span>
      </h1>
      <p className="reveal mt-8 max-w-md text-bone/90" style={{ animationDelay: "200ms" }}>
        The only boring thing on this site: a page that doesn&apos;t exist. Let&apos;s get you back to the good part.
      </p>
      <div className="reveal mt-10 flex flex-wrap justify-center gap-3" style={{ animationDelay: "300ms" }}>
        <Link href="/" className="btn-glow rounded-full bg-blood px-7 py-4 font-mono text-xs uppercase tracking-[0.2em] text-ink">
          Back to home
        </Link>
        <Link href="/#projects" className="rounded-full border border-bone/40 px-7 py-4 font-mono text-xs uppercase tracking-[0.2em] text-bone hover:border-bone">
          See the work
        </Link>
      </div>
    </main>
    </SiteChrome>
  );
}
