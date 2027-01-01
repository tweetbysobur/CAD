/** One step of a plan: empty, now, or ticked. The tick is drawn when the step is done. */
export const StepMark = ({ done, now = false }: { done: boolean; now?: boolean }) => (
  <svg viewBox="0 0 24 24" className="mt-0.5 size-5 shrink-0" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" strokeWidth="1.75" className={`transition-colors duration-300 ${done ? "fill-mat stroke-mat" : now ? "stroke-mat" : "stroke-edge"}`} />
    <path d="M7.500 12.500 10.800 15.600 16.500 9" pathLength={1} strokeWidth="2.200" stroke="#fff" style={{ strokeDasharray: 1, strokeDashoffset: done ? 0 : 1, transition: "stroke-dashoffset 320ms var(--ease-move) 120ms" }} />
    {now && <circle cx="12" cy="12" r="4" className="fill-mat" />}
  </svg>
);
