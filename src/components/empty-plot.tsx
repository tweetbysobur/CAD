import { Street } from "./street";

/** A page with nothing to show: the outline of a house that is not there. */
export function EmptyPlot({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="plot flex min-h-[min(680px,80dvh)] flex-col items-center rounded-[24px] px-5 pt-[clamp(40px,9dvh,84px)] pb-88 text-center">
      <div className="absolute inset-0 -z-10 md:hidden"><Street crop="1180 0 840 1400" built={0} /></div>
      <div className="absolute inset-0 -z-10 max-md:hidden"><Street crop="388 40 1773 1340" built={0} /></div>
      <h1 className="on arrive">{title}</h1>
      <p className="on arrive mt-3 max-w-[44ch] text-[17px] [--at:70ms]">{text}</p>
      <div className="on arrive mt-6 flex flex-wrap justify-center gap-2 [--at:140ms]">{children}</div>
    </div>
  );
}
