import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { BuildButton, RunAppButton, ShareForm } from "@/components/forms";
import { Icon } from "@/components/icons";
import { Same } from "@/components/moves";
import { Street } from "@/components/street";
import { RunStatus } from "@/components/run-status";
import { StepMark } from "@/components/step-mark";
import { Tabs } from "@/components/tabs";
import { listCommands, listFiles, listPictures } from "@/lib/building";
import { one, query } from "@/lib/db";
import { getProject, listTasks } from "@/lib/projects";
import { requireUser } from "@/lib/session";
import { shareKey } from "@/lib/sharing";

export const metadata = { title: "Project" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const project = z.uuid().safeParse(id).success ? await getProject(user.id, id) : undefined;
  if (!project) notFound();
  const [tasks, files, commands, pictures, shared, working, talks] = await Promise.all([
    listTasks(user.id, id),
    listFiles(user.id, id),
    listCommands(user.id, id),
    listPictures(user.id, id),
    shareKey(user.id, id),
    one<{ conversation_id: string }>("SELECT r.conversation_id FROM runs r JOIN conversations c ON c.id = r.conversation_id WHERE r.user_id = $1 AND c.project_id = $2 AND r.status = 'running' LIMIT 1", [user.id, id]),
    query<{ id: string; title: string }>("SELECT id, title FROM conversations WHERE user_id = $1 AND project_id = $2 ORDER BY updated_at DESC", [user.id, id]),
  ]);
  const open = !working && (!files.length || project.done < project.total);
  const wide = pictures.find((p) => p.screen !== "phone"), phone = pictures.find((p) => p.screen === "phone");
  // Sizes match the screens in browser-check.ts, so nothing jumps while they load.
  const src = (p: (typeof pictures)[number]) => `/api/pictures/${id}/${p.screen}?at=${p.taken_at.getTime()}`;
  return (
    <div className="space-y-9">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0 flex-1 basis-80 space-y-2.5"><h1>{project.name}</h1><p className="max-w-prose text-[17px] text-soft">{project.goal}</p></div>
        {/* One thing to do first. The others are quiet. */}
        <div className="flex flex-wrap gap-2">
          {working
            ? <Link href={`/workspace/${working.conversation_id}`} className="btn">See CAD working</Link>
            : <><Link href={`/workspace?project=${id}`} className="btn btn-quiet">Ask for a change</Link>{open && <BuildButton id={id} started={talks.length > 0} quiet={Boolean(project.app_url)} />}</>}
          {!project.app_url && project.start_command && !working && <RunAppButton id={id} />}
          {project.app_url && <a href={project.app_url} target="_blank" rel="noreferrer" className="btn">Open the app <Icon name="open" size={18} /></a>}
        </div>
      </header>
      {pictures.length > 0 ? (
        <section aria-label="What it looks like" className="plot rounded-[24px] px-4 pt-6 sm:px-10 sm:pt-10">
          <div className="absolute inset-0 -z-10"><Street crop="388 547 1773 747" built={project.total ? project.done / project.total : 1} align="xMidYMid" /></div>
          <div className="on flex items-end gap-3 sm:gap-6">
            {wide && <Same name={`app-${id}`}><img src={src(wide)} alt={`${project.name} on a wide screen`} width={1280} height={800} style={{ flex: "1.6" }} className="sheet h-auto w-0 min-w-0 rounded-b-none max-sm:rounded-t-[10px]" /></Same>}
            {phone && <img src={src(phone)} alt={`${project.name} on a phone`} width={393} height={852} style={{ flex: "0.461" }} className="sheet h-auto w-0 min-w-0 rounded-b-none max-sm:rounded-t-[10px]" />}
          </div>
        </section>
      ) : (
        <div className="plot aspect-[16/7] min-h-52 rounded-[24px]"><Street crop="388 547 1773 747" built={project.total ? project.done / project.total : 0} walking={Boolean(working)} align="xMidYMid" /></div>
      )}
      <Tabs tabs={[
        { name: "Plan", count: tasks.length || undefined, body: tasks.length ? (
          <ol className="rows">
            {tasks.map((t) => (
              <li key={t.id} className="flex items-start gap-4 py-4">
                <StepMark done={t.status === "done"} now={t.status === "doing"} />
                <span className="min-w-0 flex-1 text-base font-medium">{t.title}{t.note && <span className="block text-[15px] font-normal text-soft">{t.note}</span>}</span>
                {t.status === "done" ? <span className="sr-only">Done</span> : <RunStatus status={t.status} />}
              </li>
            ))}
          </ol>
        ) : <p className="text-soft">No plan yet. CAD writes one when it starts building.</p> },
        ...(files.length ? [{ name: "Files", count: files.length, body: (
          <ul className="rows">
            {files.map((f) => (
              <li key={f.path}>
                <Link href={`/projects/${id}/file?path=${encodeURIComponent(f.path)}`} className="group flex min-h-13 items-center justify-between gap-4 py-2.5">
                  <span className="min-w-0 truncate font-mono text-sm transition-colors duration-150 group-hover:text-mat-text">{f.path}</span>
                  <span className="shrink-0 text-sm text-soft">{f.rules.length ? `${f.rules.length} ${f.rules.length === 1 ? "rule" : "rules"} of yours` : ""}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) }] : []),
        ...(commands.length ? [{ name: "Checks", count: commands.length, body: (
          <ul className="rows">
            {commands.map((c) => (
              <li key={c.id}>
                <details className="answer">
                  <summary className="flex min-h-13 list-none items-center justify-between gap-4 py-2.5 transition-colors duration-150 hover:text-mat-text [&::-webkit-details-marker]:hidden"><span className="min-w-0 truncate font-medium">{c.purpose}</span><RunStatus status={c.exit_code === 0 ? "passed" : "failed"} /></summary>
                  <pre className="mb-4 max-h-96 overflow-auto rounded-[14px] bg-[#073d2d] p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[#d9ece3] wrap-anywhere">{`$ ${c.command}\n${c.output}\n\n${c.exit_code === null ? "Did not finish" : `Exit code ${c.exit_code}`}, ${(c.duration_ms / 1000).toFixed(1)} seconds`}</pre>
                </details>
              </li>
            ))}
          </ul>
        ) }] : []),
        ...(talks.length ? [{ name: "Talks", count: talks.length, body: <ul className="rows">{talks.map((t) => <li key={t.id}><Link href={`/workspace/${t.id}`} className="block min-h-13 truncate py-3.5 font-medium transition-colors duration-150 hover:text-mat-text">{t.title}</Link></li>)}</ul> }] : []),
        ...(files.length && !working ? [{ name: "Share", body: <div className="max-w-2xl py-2"><ShareForm id={id} link={shared && `/example/${shared}`} /></div> }] : []),
      ]} />
    </div>
  );
}
