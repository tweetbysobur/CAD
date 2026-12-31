import Link from "next/link";
import type { Project } from "@/lib/projects";
import { RunStatus } from "./run-status";

const stage = (p: Project) => p.working ? "running" : p.total && p.done === p.total ? "done" : p.total ? `${p.done} of ${p.total} steps done` : "Not built yet";

export function ProjectList({ projects }: { projects: Project[] }) {
  return (
    <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2">
      {projects.map((p) => (
        <li key={p.id} className="min-w-0">
          <Link href={`/projects/${p.id}`} className="group block space-y-3">
            {p.pictured
              ? <img src={`/api/pictures/${p.id}/wide?at=${new Date(p.pictured).getTime()}`} alt="" width={1280} height={800} className="aspect-video h-auto w-full rounded-[10px] border object-cover object-top border-line group-hover:border-mat-text" />
              // No picture yet, so the request itself stands in its place.
              : <span className="flex aspect-video w-full items-center overflow-hidden rounded-[10px] border border-line bg-paper p-5 text-lg leading-snug group-hover:border-mat-text sm:p-6"><span className="line-clamp-4">{p.goal}</span></span>}
            <span className="flex items-baseline justify-between gap-4"><span className="min-w-0 truncate font-medium">{p.name}</span><RunStatus status={stage(p)} /></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
