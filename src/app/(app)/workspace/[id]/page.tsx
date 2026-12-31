import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Conversation } from "@/components/conversation";
import { one } from "@/lib/db";
import { getProject } from "@/lib/projects";
import { requireUser } from "@/lib/session";
import { transcript } from "@/lib/transcript";

export const metadata = { title: "Build" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const talk = z.uuid().safeParse(id).success ? await one<{ project_id: string | null }>("SELECT project_id FROM conversations WHERE id = $1 AND user_id = $2", [id, user.id]) : undefined;
  if (!talk) notFound();
  const project = talk.project_id ? await getProject(user.id, talk.project_id) : undefined;
  const page = project && `/projects/${project.id}`;
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>{project?.name ?? "New build"}</h1>
        {page && <Link href={page} className="btn btn-quiet">See the project</Link>}
      </div>
      <Conversation key={id} id={id} initial={await transcript(user.id, id)} result={project?.app_url && (
        <section aria-label="Your app" className="card grid overflow-hidden sm:grid-cols-[1.3fr_1fr]">
          {project.pictured && <img src={`/api/pictures/${project.id}/wide?at=${project.pictured.getTime()}`} alt={`${project.name} on a wide screen`} width={1280} height={800} className="aspect-video h-full w-full border-line object-cover object-top max-sm:border-b sm:border-r" />}
          <div className="flex flex-col justify-center gap-4 p-5">
            <div><p className="text-lg font-semibold">{project.name}</p><p className="text-soft">{project.done} of {project.total} steps done</p></div>
            <a href={project.app_url} target="_blank" rel="noreferrer" className="btn w-fit">Open the app</a>
          </div>
        </section>
      )} />
    </div>
  );
}
