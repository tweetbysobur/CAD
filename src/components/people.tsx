"use client";
import { useEffect, useState } from "react";
import { Mascot } from "./mascot";

/** Where each house starts in the picture of the street, which is 2400 by 1400. The window on it is 700 by 560. */
const PEOPLE = [
  ["Solo builders", "Your next idea starts with your stack and your look already in place.", 0],
  ["Hackathon builders", "You get a tested first version while you work on the idea.", 340],
  ["Freelancers", "Each client project starts the way you made your best one.", 780],
  ["Designers who code", "It studies your real screens, so new work carries your taste.", 1650],
] as const;

/** One street, a house for each kind of person. Choosing one walks CAD there. */
export function People() {
  const [at, setAt] = useState(0), [walking, setWalking] = useState(false);
  useEffect(() => {
    if (!walking) return;
    const timer = setTimeout(() => setWalking(false), 900);
    return () => clearTimeout(timer);
  }, [walking, at]);
  return (
    <div className="grid items-center gap-x-14 gap-y-8 lg:grid-cols-[1.25fr_1fr]">
      <div className="plot aspect-[5/4] rounded-[28px]" aria-hidden="true">
        <img src="/street-wide.webp" alt="" width={2400} height={1400} loading="lazy" className="walk-along absolute top-0 left-0 h-auto w-[342.857%] max-w-none" style={{ transform: `translate(${(-PEOPLE[at]![2] / 24).toFixed(3)}%, -47.5%)` }} />
        <div className="absolute bottom-[3%] left-[5%] h-[36%] [&>svg]:h-full [&>svg]:w-auto"><Mascot height={200} walking={walking} /></div>
      </div>
      <ul>
        {PEOPLE.map(([name, text], i) => (
          <li key={name} className="border-b border-line first:border-t">
            <button type="button" aria-pressed={i === at} onClick={() => { if (i !== at) { setAt(i); setWalking(true); } }} className="group block w-full py-5 text-left">
              <span className={`block text-[clamp(22px,2.3vw,30px)] leading-tight font-semibold tracking-[-0.04em] transition-colors duration-200 ${i === at ? "text-mat-text" : "text-ink group-hover:text-mat-text"}`}>{name}</span>
              <span className="mt-1 block max-w-[40ch] text-[17px] text-soft">{text}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
