import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Conversation } from "@/components/conversation";
import { Icon } from "@/components/icons";
import { Same } from "@/components/moves";
import { Street } from "@/components/street";
import { one } from "@/lib/db";
import { getProject, listTasks } from "@/lib/projects";
import { requireUser } from "@/lib/session";
import { transcript } from "@/lib/transcript";

export const metadata = { title: "Build" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const talk = z.uuid().safeParse(id).success ? await one<{ project_id: string | null }>("SELECT project_id FROM conversations WHERE id = $1 AND user_id = $2", [id, user.id]) : undefined;
  if (!talk) notFound();
  const project = talk.project_id ? await getProject(user.id, talk.project_id) : undefined;
  const tasks = project ? await listTasks(user.id, project.id) : [];
  const last = await one<{ status: string }>("SELECT status FROM runs WHERE conversation_id = $1 AND user_id = $2 ORDER BY created_at DESC LIMIT 1", [id, user.id]);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>{project?.name ?? "New build"}</h1>
        {project && <Link href={`/projects/${project.id}`} className="btn btn-quiet">See the project</Link>}
      </div>
      <Conversation key={id} id={id} initial={await transcript(user.id, id)} plan={tasks.map((t) => ({ title: t.title, status: t.status }))} result={project?.app_url && (
        <section aria-label="Your app" className="plot rounded-[24px] px-4 pt-4 sm:px-10 sm:pt-6">
          <div className="absolute inset-0 -z-10"><Street crop="388 472 1773 840" built={1} align="xMidYMid" /></div>
          <div className="on flex flex-wrap items-center justify-between gap-3 pb-4 sm:pb-6"><p className="text-[clamp(24px,3vw,34px)] leading-tight font-semibold tracking-[-0.045em]">{last?.status === "done" ? "It is ready" : "It runs, but it is not finished"}</p><a href={project.app_url} target="_blank" rel="noreferrer" className="btn">Open the app <Icon name="open" size={18} /></a></div>
          {project.pictured && <Same name={`app-${project.id}`}><img src={`/api/pictures/${project.id}/wide?at=${project.pictured.getTime()}`} alt={`${project.name} on a wide screen`} width={1280} height={800} className="sheet on aspect-[16/9] h-auto w-full rounded-b-none object-cover object-top" /></Same>}
        </section>
      )} />
    </div>
  );
}
