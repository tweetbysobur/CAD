"use client";
import { useEffect, useRef, useState } from "react";
import { Street } from "./street";

const STEPS = ["Show CAD your work", "It learns how you build", "Say what you want", "Open your app"] as const;
const between = (p: number, from: number, to: number) => Math.min(1, Math.max(0, (p - from) / (to - from)));

/** Scrolling draws the next house and puts it up, while the paper beside it shows what CAD does at that point. */
export function Story({ panels }: { panels: React.ReactNode[] }) {
  const section = useRef<HTMLDivElement>(null), scene = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);

  useEffect(() => {
    const box = section.current!, stage = scene.current!, calm = matchMedia("(prefers-reduced-motion: reduce)");
    const drawings = [...stage.querySelectorAll(".drawing")].map((g) => [...g.querySelectorAll("path")]);
    const houses = [...stage.querySelectorAll<SVGElement>(".next")], figures = [...stage.querySelectorAll(".drawer")];
    let frame = 0, resting = 0;
    const show = () => {
      frame = 0;
      const p = between(-box.getBoundingClientRect().top, 0, box.offsetHeight - innerHeight);
      const drawn = between(p, 0.02, 0.44), up = between(p, 0.46, 0.86);
      for (const lines of drawings) lines.forEach((l, i) => { l.style.strokeDashoffset = String(1 - between(drawn * lines.length, i, i + 1)); });
      for (const h of houses) h.style.clipPath = `inset(${((1 - up) * 100).toFixed(1)}% 0 0 0)`;
      stage.style.transform = calm.matches ? "" : `scale(${(1 + p * 0.2).toFixed(4)})`;
      setAt(Math.min(STEPS.length - 1, Math.floor(p * STEPS.length)));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(show);
      for (const f of figures) f.classList.add("walk");
      clearTimeout(resting);
      resting = window.setTimeout(() => { for (const f of figures) f.classList.remove("walk"); }, 220);
    };
    const near = new IntersectionObserver(([e]) => {
      if (e!.isIntersecting) { addEventListener("scroll", onScroll, { passive: true }); show(); } else removeEventListener("scroll", onScroll);
    });
    near.observe(box);
    addEventListener("resize", show);
    return () => { near.disconnect(); removeEventListener("scroll", onScroll); removeEventListener("resize", show); cancelAnimationFrame(frame); clearTimeout(resting); };
  }, []);

  const go = (i: number) => {
    const box = section.current!, length = box.offsetHeight - innerHeight;
    scrollTo({ top: box.offsetTop + length * ((i + 0.55) / STEPS.length), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <div ref={section} className="relative h-[460svh]">
      <div className="sticky top-0 h-svh p-2.5">
        <div className="plot h-full rounded-[28px]">
          <div ref={scene} className="scrub absolute inset-0 -z-10 origin-[74%_78%] max-md:origin-[50%_74%]"><Street built={0.001} align="xMaxYMax" /></div>
          <div className="sheet absolute rounded-[24px] p-5 max-md:inset-x-2.5 max-md:top-[84px] sm:p-7 md:top-1/2 md:left-[clamp(20px,5vw,84px)] md:w-[min(460px,42vw)] md:-translate-y-1/2">
            <ol className="grid">
              {STEPS.map((title, i) => (
                <li key={title} inert={i !== at} className={`panel col-start-1 row-start-1 ${i === at ? "here" : i < at ? "past" : ""}`}>
                  <h3 className="text-[clamp(25px,2.6vw,34px)] leading-[1.06] tracking-[-0.045em]">{title}</h3>
                  {panels[i]}
                </li>
              ))}
            </ol>
            <div className="mt-5 flex gap-1.5">
              {STEPS.map((title, i) => <button key={title} type="button" aria-label={title} aria-current={i === at ? "step" : undefined} onClick={() => go(i)} className="group -my-4 flex-1 py-5"><span className={`block h-1 rounded-full transition-colors duration-200 ${i <= at ? "bg-mat" : "bg-line group-hover:bg-edge"}`} /></button>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
