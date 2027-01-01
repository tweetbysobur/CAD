"use client";
import { useLayoutEffect, useRef, useState } from "react";

/** One part of a project at a time. Arrow keys move between them. */
export function Tabs({ tabs }: { tabs: { name: string; count?: number; body: React.ReactNode }[] }) {
  const [at, setAt] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const [marker, setMarker] = useState<string>();
  useLayoutEffect(() => {
    const row = buttons.current[at]!.parentElement!;
    const measure = () => { const b = buttons.current[at]!; setMarker(`inset(0 ${row.offsetWidth - b.offsetLeft - b.offsetWidth}px 0 ${b.offsetLeft}px round 10px)`); };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(row);
    return () => watch.disconnect();
  }, [at]);
  const move = (to: number) => { const next = (to + tabs.length) % tabs.length; setAt(next); buttons.current[next]?.focus(); };
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Parts of this project" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:w-fit sm:rounded-[14px] sm:bg-desk sm:p-1">
        <div role="presentation" className="relative flex w-max gap-1">
        {marker && <span aria-hidden="true" className="marker absolute inset-0 bg-mat-pale sm:bg-white" style={{ clipPath: marker }} />}
        {tabs.map((t, i) => (
          <button key={t.name} ref={(b) => { buttons.current[i] = b; }} type="button" role="tab" id={`tab-${i}`} aria-selected={i === at} aria-controls={`part-${i}`} tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)}
            onKeyDown={(e) => { if (e.key === "ArrowRight") move(at + 1); if (e.key === "ArrowLeft") move(at - 1); }}
            className={`relative flex min-h-11 shrink-0 items-center gap-2 rounded-[10px] px-4 font-medium transition-colors duration-200 ${i === at ? "text-mat-text sm:text-ink" : "text-soft hover:text-ink"}`}>
            {t.name}{t.count !== undefined && <span className="text-sm text-soft tabular-nums">{t.count}</span>}
          </button>
        ))}
        </div>
      </div>
      {tabs.map((t, i) => <div key={t.name} role="tabpanel" id={`part-${i}`} aria-labelledby={`tab-${i}`} hidden={i !== at} className="settle">{t.body}</div>)}
    </div>
  );
}
