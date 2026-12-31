import Link from "next/link";
import { notFound } from "next/navigation";
import { Sources } from "@/components/reasons";
import { Street } from "@/components/street";
import { RunStatus } from "@/components/run-status";
import { sharedProject } from "@/lib/sharing";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ key: string }> }) {
  return { title: (await sharedProject((await params).key))?.name ?? "Not found" };
}

const FIRST = 6;
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const p = await sharedProject(key);
  if (!p) notFound();
  const passed = p.commands.filter((c) => c.exit_code === 0).length, minutes = p.seconds && Math.max(1, Math.round(p.seconds / 60));
  const choice = (c: (typeof p.choices)[number]) => (
    <li key={c.statement} className="grid gap-x-8 gap-y-2 py-5 md:grid-cols-[1fr_1fr]">
      <p className="text-[17px] leading-snug font-medium">{c.statement}</p>
      <div className="space-y-1">
        <Sources evidence={c.evidence} />
        <p className="text-sm text-soft">Shaped {c.files.slice(0, 2).map((f, i) => <span key={f}>{i > 0 && ", "}<Link href={`/example/${key}/file?path=${encodeURIComponent(f)}`} className="font-mono text-ink underline wrap-anywhere">{f.split("/").at(-1)}</Link></span>)}{c.files.length > 2 && ` and ${c.files.length - 2} more`}</p>
      </div>
    </li>
  );
  return (
    <>
      <section className="bg-paper">
        <div className="mx-auto grid max-w-5xl gap-x-14 gap-y-5 px-4 pt-10 sm:px-8 sm:pt-14 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <h1 className="max-w-[16ch] text-[clamp(34px,4.8vw,54px)] leading-[1.03] tracking-[-0.045em]"><span className="text-mat-text">One sentence in.</span> An app built one person&rsquo;s way.</h1>
          <p className="max-w-[48ch] text-lg text-soft">CAD read the code this person had already written and learned how they build. Then they typed: <q className="font-medium text-ink">{p.goal}</q></p>
        </div>
      </section>
      <div className="mx-auto max-w-5xl space-y-14 px-4 py-12 sm:px-8 sm:py-16">
        {p.pictures.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-2xl">{p.name}{minutes ? `, after ${minutes} ${minutes === 1 ? "minute" : "minutes"} of CAD's work` : ""}</h2>
            <div className="plot flex items-end gap-3 px-4 pt-6 sm:gap-6 sm:px-10 sm:pt-10">
              <div className="absolute inset-0 -z-10"><Street crop="388 547 1773 747" built={1} align="xMidYMid" /></div>
              {p.pictures.map((x) => (
                <img key={x.screen} src={`/example/${key}/picture/${x.screen}?at=${x.taken_at.getTime()}`} alt={`${p.name} on a ${x.screen === "phone" ? "phone" : "wide screen"}`}
                  width={x.screen === "phone" ? 393 : 1280} height={x.screen === "phone" ? 852 : 800} style={{ flex: x.screen === "phone" ? "0.461" : "1.6" }} className="sheet h-auto w-0 min-w-0 rounded-b-none max-sm:rounded-t-[8px]" />
              ))}
            </div>
          </section>
        )}
        <section>
          <h2 className="text-2xl">Where each choice came from</h2>
          <p className="mt-2 max-w-prose text-soft">Each choice links to the file or line in an earlier project where CAD found it.</p>
          <ul className="mt-4 divide-y divide-line border-y border-line">{p.choices.slice(0, FIRST).map(choice)}</ul>
          {p.choices.length > FIRST && (
            <details className="group">
              <summary className="btn btn-quiet mt-4 group-open:hidden">See all {p.choices.length} choices</summary>
              <ul className="divide-y divide-line border-b border-line">{p.choices.slice(FIRST).map(choice)}</ul>
            </details>
          )}
        </section>
        {p.commands.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-2xl">What CAD ran, in order</h2>
            <p className="max-w-prose text-soft">{passed} of {p.commands.length} commands passed. The failed ones are here too. Open one to see its real output.</p>
            <ul className="rows max-h-[28rem] overflow-y-auto">
              {p.commands.map((c) => (
                <li key={c.id}>
                  <details>
                    <summary className="flex min-h-12 items-center justify-between gap-4 px-4 py-3 hover:bg-mat-pale sm:px-5"><span className="min-w-0">{c.purpose}</span><RunStatus status={c.exit_code === 0 ? "passed" : "failed"} /></summary>
                    <pre className="max-h-80 overflow-auto p-4 bg-desk font-mono text-xs whitespace-pre-wrap wrap-anywhere">{`$ ${c.command}\n${c.output}`}</pre>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="space-y-4">
          <h2 className="text-2xl">Files</h2>
          <ul className="rows">
            {p.files.map((f) => (
              <li key={f.path}><Link href={`/example/${key}/file?path=${encodeURIComponent(f.path)}`} className="flex min-h-12 items-center justify-between gap-4 px-4 py-3 hover:bg-mat-pale sm:px-5"><span className="min-w-0 truncate font-mono text-sm">{f.path}</span><span className="shrink-0 text-sm text-soft">{f.rules.length ? `${f.rules.length} ${f.rules.length === 1 ? "rule" : "rules"}` : ""}</span></Link></li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
