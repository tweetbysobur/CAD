import Link from "next/link";
import { z } from "zod";
import { Conversation } from "@/components/conversation";
import { query } from "@/lib/db";
import { getProject } from "@/lib/projects";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Workspace" };
export default async function Page({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  const user = await requireUser();
  const wanted = z.uuid().safeParse((await searchParams).project);
  const project = wanted.success ? await getProject(user.id, wanted.data) : undefined;
  const talks = await query<{ id: string; title: string }>("SELECT id, title FROM conversations WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 20", [user.id]);
  return (
    <div className="space-y-8">
      <h1>{project ? `Work on ${project.name}` : "Workspace"}</h1>
      <Conversation key={project?.id ?? "new"} initial={[]} projectId={project?.id} />
      {talks.length > 0 && (
        <section className="space-y-3">
          <h2>Earlier conversations</h2>
          <ul className="card divide-y divide-line">{talks.map((t) => <li key={t.id}><Link href={`/workspace/${t.id}`} className="block truncate p-4 hover:bg-mat-pale sm:px-5">{t.title}</Link></li>)}</ul>
        </section>
      )}
    </div>
  );
}
