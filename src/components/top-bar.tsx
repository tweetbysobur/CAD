"use client";
import { useEffect, useRef } from "react";

/** Steps aside while someone reads down the page, and is back the moment they scroll up. */
export function TopBar({ children }: { children: React.ReactNode }) {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let before = scrollY;
    const onScroll = () => {
      const now = scrollY, moved = now - before;
      if (Math.abs(moved) < 6) return;
      bar.current!.toggleAttribute("data-away", moved > 0 && now > 160);
      before = now;
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);
  return <div ref={bar} className="top-bar sheet flex items-center justify-between gap-3 rounded-[18px] p-1.5 pl-3">{children}</div>;
}
