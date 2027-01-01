import Link from "next/link";
import { z } from "zod";
import { Conversation } from "@/components/conversation";
import { RunStatus } from "@/components/run-status";
import { query } from "@/lib/db";
import { getProject } from "@/lib/projects";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Workspace" };
const DAY = new Intl.DateTimeFormat("en", { day: "numeric", month: "long" });

export default async function Page({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  const user = await requireUser();
  const wanted = z.uuid().safeParse((await searchParams).project);
  const project = wanted.success ? await getProject(user.id, wanted.data) : undefined;
  const talks = await query<{ id: string; title: string; name: string | null; status: string | null; updated_at: Date }>(
    `SELECT c.id, c.title, c.updated_at, p.name, (SELECT status FROM runs r WHERE r.conversation_id = c.id ORDER BY r.created_at DESC LIMIT 1) AS status
     FROM conversations c LEFT JOIN projects p ON p.id = c.project_id WHERE c.user_id = $1 AND ($2::uuid IS NULL OR c.project_id = $2) ORDER BY c.updated_at DESC LIMIT 20`, [user.id, project?.id ?? null]);
  return (
    <div className="space-y-10">
      <div className="space-y-6"><h1>{project ? `What should change in ${project.name}?` : "Tell CAD what to do"}</h1><Conversation key={project?.id ?? "new"} initial={[]} projectId={project?.id} /></div>
      {talks.length > 0 && (
        <section className="space-y-3">
          <h2>Earlier</h2>
          <ul className="rows">{talks.map((t) => (
            <li key={t.id}><Link href={`/workspace/${t.id}`} className="group flex min-h-18 items-center gap-4 py-3">
              <span className="min-w-0 flex-1"><span className="block truncate text-base font-medium transition-colors duration-150 group-hover:text-mat-text">{t.name ?? t.title}</span><span className="block truncate text-soft">{t.name ? t.title.replace(/\.$/, "") : "No project"}, {DAY.format(t.updated_at)}</span></span>
              {t.status && <RunStatus status={t.status} />}
            </Link></li>))}</ul>
        </section>
      )}
    </div>
  );
}
