"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Virtual scrolling: only the rows on screen exist in the page, so a list of 100,000 rows is as
 * light as a list of 20. Rows all have the same height.
 */
export default function VirtualList<T>({
  items,
  rowHeight,
  render,
  onEnd,
  className = "",
}: {
  items: T[];
  rowHeight: number;
  render: (item: T, index: number) => React.ReactNode;
  /** Called when the end of the list comes near, to load more. */
  onEnd?: () => void;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ top: 0, height: 800 });

  useEffect(() => {
    const el = box.current!;
    let raf = 0;
    const measure = () => {
      raf = 0;
      setView({ top: el.scrollTop, height: el.clientHeight });
    };
    const queue = () => (raf ||= requestAnimationFrame(measure));
    const size = new ResizeObserver(queue);
    size.observe(el);
    el.addEventListener("scroll", queue, { passive: true });
    return () => {
      size.disconnect();
      el.removeEventListener("scroll", queue);
      cancelAnimationFrame(raf);
    };
  }, []);

  const EXTRA = 6;
  const first = Math.max(0, Math.floor(view.top / rowHeight) - EXTRA);
  const last = Math.min(items.length, Math.ceil((view.top + view.height) / rowHeight) + EXTRA);
  const nearEnd = last >= items.length - 20;

  useEffect(() => {
    if (nearEnd) onEnd?.();
  }, [nearEnd, items.length, onEnd]);

  return (
    <div ref={box} className={`relative overflow-y-auto overscroll-contain ${className}`} role="list" aria-label={`${items.length} rows loaded`}>
      <div style={{ height: items.length * rowHeight }}>
        {items.slice(first, last).map((item, i) => (
          <div key={first + i} role="listitem" aria-posinset={first + i + 1} className="absolute inset-x-0" style={{ top: (first + i) * rowHeight, height: rowHeight }}>
            {render(item, first + i)}
          </div>
        ))}
      </div>
    </div>
  );
}
