import Link from "next/link";
import type { Project } from "@/lib/projects";
import { Icon } from "./icons";
import { Same } from "./moves";
import { RunStatus } from "./run-status";
import { PLOT, Street } from "./street";

const finished = (p: Project) => Boolean(p.total) && p.done === p.total;
const stage = (p: Project) => p.working ? "running" : finished(p) ? "done" : p.total ? `${p.done} of ${p.total} steps done` : "Not built yet";
const picture = (p: Project) => <img src={`/api/pictures/${p.id}/wide?at=${new Date(p.pictured!).getTime()}`} alt="" width={1280} height={800} className="absolute inset-0 size-full object-cover object-top" />;

/** What can be seen gets a picture. What is still going up gets a line, with its house as far as the plan is. */
export function ProjectList({ projects }: { projects: Project[] }) {
  const seen = projects.filter((p) => p.pictured), rest = projects.filter((p) => !p.pictured);
  return (
    <div className="space-y-12">
      {seen.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5">
          {seen.map((p, i) => (
            <li key={p.id} className={`min-w-0 ${i === 0 && seen.length % 2 ? "sm:col-span-2" : ""}`}>
              <Link href={`/projects/${p.id}`} className="card group block p-2">
                <Same name={`app-${p.id}`}><span className={`relative block overflow-hidden rounded-[14px] bg-desk ${i === 0 && seen.length % 2 ? "aspect-[16/10] sm:aspect-[16/8]" : "aspect-[16/10]"}`}>{picture(p)}</span></Same>
                <span className="flex items-start gap-3 px-3 pt-4 pb-3">
                  <span className="min-w-0 flex-1 space-y-1"><span className="block truncate text-xl leading-tight font-semibold tracking-[-0.035em]">{p.name}</span><span className="line-clamp-2 block text-soft">{p.goal}</span><span className="block pt-1.5"><RunStatus status={stage(p)} /></span></span>
                  <Icon name="open" className="mt-0.5 text-edge transition-colors duration-150 group-hover:text-mat-text" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {rest.length > 0 && (
        <section className="space-y-4">
          <h2>Still going up</h2>
          <ul className="rows">
            {rest.map((p) => (
              <li key={p.id}>
                <Link href={`/projects/${p.id}`} className="group flex items-center gap-4 py-3 sm:gap-5">
                  <span className="plot h-18 w-26 shrink-0 rounded-[12px] sm:h-20 sm:w-32"><Street crop={PLOT} built={p.total ? p.done / p.total : 0} walking={Boolean(p.working)} align="xMidYMid" /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-lg font-semibold tracking-[-0.025em] transition-colors duration-150 group-hover:text-mat-text">{p.name}</span><span className="block truncate text-soft max-sm:hidden">{p.goal}</span><span className="sm:hidden"><RunStatus status={stage(p)} /></span></span>
                  <span className="max-sm:hidden"><RunStatus status={stage(p)} /></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
