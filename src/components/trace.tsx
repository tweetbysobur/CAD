import { Mascot } from "./mascot";

/**
 * One real choice, followed from an old project to a new one. Every word in the three sheets is copied
 * from the files it names: a public repository, a rule CAD made from it, and a page CAD built with it.
 */
const SOURCE = "https://github.com/tweetbysobur/RUA/blob/main/docs/brand/README.md?plain=1#L73";

function Sheet({ title, file, children, at }: { title: string; file: React.ReactNode; children: React.ReactNode; at: number }) {
  return (
    <figure className="sheet flex min-w-0 flex-col rounded-[14px] border border-line bg-paper text-ink" style={{ "--at": `${at}ms` } as React.CSSProperties}>
      <figcaption className="border-b border-line px-4 py-3 sm:px-5"><span className="block font-semibold">{title}</span><span className="block truncate text-sm text-soft">{file}</span></figcaption>
      <div className="flex flex-1 flex-col justify-center py-4">{children}</div>
    </figure>
  );
}
function Line({ children, hit, n }: { children: React.ReactNode; hit?: boolean; n?: number }) {
  return <p className={`flex min-w-0 gap-3 px-4 py-0.5 font-mono text-[13px] leading-6 sm:px-5 ${hit ? "hit font-medium text-ink" : "text-soft"}`}>{n && <span className="w-5 shrink-0 text-right tabular-nums">{n}</span>}<span className="truncate whitespace-pre">{children}</span></p>;
}

export function Trace({ stacked = false }: { stacked?: boolean }) {
  return (
    <div className="trace">
      <div className="track" aria-hidden="true"><span className="drawn" /><span className="walker"><Mascot height={92} walking /></span></div>
      <div className={`grid gap-4 pt-5 ${stacked ? "" : "lg:grid-cols-3"}`}>
        <Sheet at={300} title="A line you wrote" file={<a href={SOURCE} target="_blank" rel="noreferrer" className="underline">RUA, docs/brand/README.md</a>}>
          <Line n={72}>- The hero headline has Every Word Capitalised. Other headings stay in sentence case</Line>
          <Line n={73} hit>- Figures are tabular everywhere.</Line>
          <Line n={74}>- Lucide icons at 1.75 stroke, 16, 20 or 24px.</Line>
        </Sheet>
        <Sheet at={900} title="The rule CAD learned" file="Found in 3 places, in 2 projects">
          <p className="px-4 text-[17px] leading-snug sm:px-5">Set interfaces in Geist, with Geist Mono for addresses and amounts, and <span className="hit-text">tabular figures everywhere.</span></p>
        </Sheet>
        <Sheet at={1500} title="The code CAD wrote next" file="Coin purse, src/app/globals.css">
          <Line>{"  font-family: var(--font-sans), sans-serif;"}</Line>
          <Line hit>{"  font-variant-numeric: tabular-nums;"}</Line>
          <Line>{"}"}</Line>
        </Sheet>
      </div>
    </div>
  );
}
