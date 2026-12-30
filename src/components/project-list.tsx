import Link from "next/link";
import type { Project } from "@/lib/projects";

export function ProjectList({ projects }: { projects: Project[] }) {
  if (!projects.length) return <p className="text-soft">No projects yet. Tell CAD what to build, or <Link href="/projects" className="text-mat-text underline">create one yourself</Link>.</p>;
  return (
    <ul className="card divide-y divide-line">
      {projects.map((p) => (
        <li key={p.id}>
          <Link href={`/projects/${p.id}`} className="flex items-center justify-between gap-4 p-4 hover:bg-mat-pale sm:px-5">
            <span className="min-w-0"><span className="block font-medium">{p.name}</span><span className="block truncate text-soft">{p.goal}</span></span>
            <span className="shrink-0 text-sm text-soft tabular-nums">{p.total ? `${p.done} of ${p.total} done` : "No plan yet"}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
