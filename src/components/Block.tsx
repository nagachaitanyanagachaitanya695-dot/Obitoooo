import DragRow from "./DragRow";

/** One numbered part of an inner page: its name on the left, the words on a readable base on the right. */
export default function Block({ n, title, children, plain = false }: { n: number; title: string; children: React.ReactNode; plain?: boolean }) {
  const id = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return (
    <section className="grid grid-cols-1 gap-6 px-5 py-9 sm:px-10 lg:grid-cols-[minmax(0,0.4fr)_minmax(0,1fr)] lg:gap-8" aria-labelledby={id}>
      <h2 id={id} className="font-display text-[clamp(1.9rem,3.4vw,3rem)] uppercase leading-[0.95]">
        <span className="mb-3 block font-mono text-[11px] tracking-[0.3em] text-blood">{String(n).padStart(2, "0")}</span>
        {title}
      </h2>
      {/* min-w-0: a wide table scrolls inside its box instead of making the whole page wider */}
      <div className={plain ? "min-w-0" : "glass min-w-0 rounded-3xl p-6 text-bone/95 sm:p-9"}>{children}</div>
    </section>
  );
}

export function Answers({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-bone/20">
      {items.map((f) => (
        <div key={f.q} className="py-6 first:pt-0 last:pb-0">
          <h3 className="font-serif text-2xl italic leading-tight text-bone sm:text-3xl">{f.q}</h3>
          <p className="mt-3 max-w-2xl leading-relaxed text-bone/90">{f.a}</p>
        </div>
      ))}
    </div>
  );
}

export function Points({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-3">
      {items.map((t) => (
        <li key={t} className="flex gap-3 leading-relaxed">
          <span aria-hidden className="text-blood">
            ✦
          </span>
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * A table that may be wider than a phone: it slides sideways inside its box. `relative` keeps the
 * hidden labels for screen readers inside too, otherwise they would widen the page.
 */
export function Wide({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <p aria-hidden className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-ember sm:hidden">
        Swipe to compare →
      </p>
      <DragRow role="region" aria-label={label} tabIndex={0} className="relative -mx-2">
        {children}
      </DragRow>
    </>
  );
}
