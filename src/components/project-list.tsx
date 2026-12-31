import Link from "next/link";
import type { Project } from "@/lib/projects";
import { RunStatus } from "./run-status";
import { PLOT, Street } from "./street";

const stage = (p: Project) => p.working ? "running" : p.total && p.done === p.total ? "done" : p.total ? `${p.done} of ${p.total} steps done` : "Not built yet";

export function ProjectList({ projects }: { projects: Project[] }) {
  return (
    <ul className="grid gap-x-6 gap-y-9 sm:grid-cols-2">
      {projects.map((p) => (
        <li key={p.id} className="min-w-0">
          <Link href={`/projects/${p.id}`} className="group block space-y-3">
            <span className="plot block aspect-[16/10] rounded-[18px]">
              {/* A house as far up as the plan is, until there is a real picture. */}
              {p.pictured
                ? <img src={`/api/pictures/${p.id}/wide?at=${new Date(p.pictured).getTime()}`} alt="" width={1280} height={800} className="absolute inset-0 size-full object-cover object-top" />
                : <Street crop={PLOT} built={p.total ? p.done / p.total : 0} align="xMidYMid" />}
            </span>
            <span className="flex items-baseline justify-between gap-4"><span className="min-w-0 truncate text-lg font-semibold tracking-[-0.02em] group-hover:text-mat-text">{p.name}</span><RunStatus status={stage(p)} /></span>
            <span className="-mt-2 line-clamp-2 block text-soft">{p.goal}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
