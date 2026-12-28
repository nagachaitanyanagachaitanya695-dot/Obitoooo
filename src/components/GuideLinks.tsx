import Link from "next/link";
import type { Guide } from "@/content/guides";

export default function GuideLinks({ items }: { items: Guide[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {items.map((g) => (
        <li key={g.slug}>
          <Link href={`/guides/${g.slug}`} className="glass group block h-full rounded-3xl p-6 transition-colors">
            <span className="block font-serif text-2xl italic leading-tight transition-colors group-hover:text-ember">{g.name} →</span>
            <span className="mt-2 block text-sm leading-relaxed text-bone/90">{g.description}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
