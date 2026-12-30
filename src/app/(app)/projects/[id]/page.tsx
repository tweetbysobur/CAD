import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { RunStatus } from "@/components/run-status";
import { query } from "@/lib/db";
import { getProject, listTasks } from "@/lib/projects";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Project" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const project = z.uuid().safeParse(id).success ? await getProject(user.id, id) : undefined;
  if (!project) notFound();
  const [tasks, talks] = await Promise.all([
    listTasks(user.id, id),
    query<{ id: string; title: string }>("SELECT id, title FROM conversations WHERE user_id = $1 AND project_id = $2 ORDER BY updated_at DESC", [user.id, id]),
  ]);
  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 basis-72 space-y-2"><h1>{project.name}</h1><p className="max-w-prose text-soft">{project.goal}</p></div>
        <Link href={`/workspace?project=${id}`} className="btn">Work on this with CAD</Link>
      </header>
      <section className="space-y-3">
        <h2>Plan</h2>
        {tasks.length ? (
          <ol className="card divide-y divide-line">
            {tasks.map((t) => (
              <li key={t.id} className="flex items-start gap-4 p-4 sm:px-5">
                <span className="w-5 shrink-0 text-soft tabular-nums">{t.position}</span>
                <span className="min-w-0 flex-1">{t.title}{t.note && <span className="block text-sm text-soft">{t.note}</span>}</span>
                <RunStatus status={t.status} />
              </li>
            ))}
          </ol>
        ) : <p className="text-soft">No plan yet. Ask CAD to plan this project.</p>}
      </section>
      {talks.length > 0 && (
        <section className="space-y-3">
          <h2>Conversations</h2>
          <ul className="card divide-y divide-line">{talks.map((t) => <li key={t.id}><Link href={`/workspace/${t.id}`} className="block truncate p-4 hover:bg-mat-pale sm:px-5">{t.title}</Link></li>)}</ul>
        </section>
      )}
    </div>
  );
}
