"use client";
import { useState } from "react";
import { PLOT, Street } from "./street";

const STEPS = [
  { shot: "learn", title: "Show CAD your work", text: "Choose the repositories you are proud of. CAD reads them and never changes them.", alt: "The Learn from GitHub page with a list of repositories and some of them chosen" },
  { shot: "rules", title: "Check what it learned", text: "You get rules in plain words. Each one links to the line it came from.", alt: "The Your rules page, a list of rules with links to the lines they came from" },
  { shot: "working", title: "Say what you want", text: "Type a sentence, or add a picture of what you have in mind. CAD opens your closest projects, then plans, writes and tests.", alt: "CAD at work on a booking app, with the steps it has finished" },
  { shot: "done", title: "Open your app", text: "It is running on its own address, and CAD has already used it in a real browser.", alt: "A finished booking app with a button to open it" },
] as const;

/** The real app on the street. Choosing a line changes the screen. */
export function Tour() {
  const [at, setAt] = useState(0);
  return (
    <div className="tour mt-10 grid items-center gap-x-14 gap-y-7 sm:mt-14 lg:grid-cols-[1fr_1.7fr]">
      <ol>
        {STEPS.map(({ title, text }, i) => (
          <li key={title}>
            <button type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={`block w-full border-l-4 py-3.5 pl-5 text-left lg:py-4 ${i === at ? "border-mat" : "border-mat-pale text-soft hover:text-ink"}`}>
              <span className="block text-xl font-semibold tracking-[-0.03em]">{title}</span>
              <span className={`mt-1 block max-w-[44ch] ${i === at ? "" : "max-lg:hidden"}`}>{text}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="plot aspect-[4/3] rounded-[28px] max-sm:aspect-[4/5]">
        <Street crop={PLOT} built={at / (STEPS.length - 1)} align="xMidYMax" />
        <div className="sheet absolute top-[8%] left-[7%] h-[92%] w-[120%] overflow-hidden rounded-tl-[16px] rounded-b-none max-sm:left-[8%] max-sm:w-[84%] max-sm:rounded-tr-[16px]">
          {STEPS.map(({ shot, alt }, i) => (
            <picture key={shot}>
              <source media="(max-width: 639px)" srcSet={`/shots/${shot}-phone.webp`} />
              <img src={`/shots/${shot}.webp`} alt={alt} aria-hidden={i !== at} loading="lazy" width={2200} height={1500} className={`shot absolute inset-x-0 top-0 h-auto w-full ${i === at ? "" : "opacity-0"}`} />
            </picture>
          ))}
        </div>
      </div>
    </div>
  );
}
