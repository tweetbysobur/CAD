"use client";
import { useRef, useState } from "react";

/** One part of a project at a time. Arrow keys move between them. */
export function Tabs({ tabs }: { tabs: { name: string; count?: number; body: React.ReactNode }[] }) {
  const [at, setAt] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (to: number) => { const next = (to + tabs.length) % tabs.length; setAt(next); buttons.current[next]?.focus(); };
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Parts of this project" className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:w-fit sm:rounded-[14px] sm:bg-desk sm:p-1">
        {tabs.map((t, i) => (
          <button key={t.name} ref={(b) => { buttons.current[i] = b; }} type="button" role="tab" id={`tab-${i}`} aria-selected={i === at} aria-controls={`part-${i}`} tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)}
            onKeyDown={(e) => { if (e.key === "ArrowRight") move(at + 1); if (e.key === "ArrowLeft") move(at - 1); }}
            className={`flex min-h-11 shrink-0 items-center gap-2 rounded-[10px] px-4 font-medium transition-[background-color,color,box-shadow] duration-200 ${i === at ? "bg-mat-pale text-mat-text sm:bg-white sm:text-ink sm:shadow-[0_1px_3px_rgb(8_60_44/0.18)]" : "text-soft hover:text-ink"}`}>
            {t.name}{t.count !== undefined && <span className="text-sm text-soft tabular-nums">{t.count}</span>}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => <div key={t.name} role="tabpanel" id={`part-${i}`} aria-labelledby={`tab-${i}`} hidden={i !== at} className="settle">{t.body}</div>)}
    </div>
  );
}
