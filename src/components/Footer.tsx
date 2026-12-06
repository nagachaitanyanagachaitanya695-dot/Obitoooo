import Link from "next/link";

const COLS = [
  {
    title: "Studio",
    links: [
      { label: "About", href: "/about" },
      { label: "Blog", href: "/blog" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Services",
    links: [
      { label: "3D & WebGL", href: "/#services" },
      { label: "Brand & Identity", href: "/#services" },
      { label: "Product Design", href: "/#services" },
    ],
  },
];

const SOCIALS = [
  { label: "GitHub", href: "https://github.com/nagachaitanyanagachaitanya695-dot/Obitoooo" },
  { label: "Twitter", href: "#" },
  { label: "Dribbble", href: "#" },
];

export default function Footer() {
  return (
    <footer className="relative mt-24 border-t border-white/10">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet to-magenta text-sm font-bold">
              O
            </span>
            <span className="text-lg font-semibold">
              Obito<span className="text-gradient">ooo</span>
            </span>
          </Link>
          <p className="mt-4 max-w-xs text-sm text-muted">
            An immersive digital studio. We design and build 3D websites, bold
            brands, and products that move.
          </p>
        </div>

        {COLS.map((col) => (
          <div key={col.title}>
            <h4 className="text-sm font-semibold text-foreground">{col.title}</h4>
            <ul className="mt-4 space-y-2">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-sm text-muted transition-colors hover:text-foreground">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <h4 className="text-sm font-semibold text-foreground">Social</h4>
          <ul className="mt-4 space-y-2">
            {SOCIALS.map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  target={l.href.startsWith("http") ? "_blank" : undefined}
                  rel="noreferrer"
                  className="text-sm text-muted transition-colors hover:text-foreground"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 border-t border-white/10 px-5 py-6 text-xs text-muted sm:flex-row">
        <p>© {new Date().getFullYear()} Obitoooo. All rights reserved.</p>
        <p>
          Built with <span className="text-gradient">Next.js + WebGL</span>
        </p>
      </div>
    </footer>
  );
}
