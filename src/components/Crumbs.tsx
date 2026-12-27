import Link from "next/link";

/** Where this page sits, as links. */
export default function Crumbs({ items }: { items: { name: string; path?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="reveal font-mono text-[11px] uppercase tracking-[0.2em] text-bone/85">
      <ol className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {[{ name: "Home", path: "/" }, ...items].map((c, i) => (
          <li key={c.name} className="flex items-center gap-3">
            {i > 0 && <span aria-hidden className="text-blood">/</span>}
            {c.path ? (
              <Link href={c.path} className="py-2 transition-colors hover:text-bone">
                {c.name}
              </Link>
            ) : (
              <span aria-current="page" className="py-2 text-bone/80">
                {c.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
