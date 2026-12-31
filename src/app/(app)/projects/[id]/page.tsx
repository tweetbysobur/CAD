import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { BuildButton, RunAppButton, ShareForm } from "@/components/forms";
import { Street } from "@/components/street";
import { RunStatus } from "@/components/run-status";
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
  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 basis-72 space-y-2"><h1>{project.name}</h1><p className="max-w-prose text-soft">{project.goal}</p></div>
        <div className="flex flex-wrap gap-2">
          {project.app_url && <a href={project.app_url} target="_blank" rel="noreferrer" className="btn btn-quiet">Open the app</a>}
          {!project.app_url && project.start_command && !working && <RunAppButton id={id} />}
          {(!files.length || project.done < project.total) && !working && <BuildButton id={id} started={talks.length > 0} />}
          {working
            ? <Link href={`/workspace/${working.conversation_id}`} className="btn">See CAD working</Link>
            : <Link href={`/workspace?project=${id}`} className={`btn ${files.length ? "" : "btn-quiet"}`}>Tell CAD something</Link>}
        </div>
      </header>
      {pictures.length > 0 && (
        <section aria-label="What it looks like" className="plot px-4 pt-6 sm:px-10 sm:pt-10">
          <div className="absolute inset-0 -z-10"><Street crop="388 547 1773 747" built={project.total ? project.done / project.total : 1} align="xMidYMid" /></div>
          <div className="on flex items-end gap-3 sm:gap-6">
            {pictures.map((p) => (
              // Sizes match the screens in browser-check.ts, so nothing jumps while they load.
              <img key={p.screen} src={`/api/pictures/${id}/${p.screen}?at=${p.taken_at.getTime()}`} alt={`${project.name} on a ${p.screen === "phone" ? "phone" : "wide screen"}`}
                width={p.screen === "phone" ? 393 : 1280} height={p.screen === "phone" ? 852 : 800} style={{ flex: p.screen === "phone" ? "0.461" : "1.6" }} className="sheet h-auto w-0 min-w-0 rounded-b-none max-sm:rounded-t-[8px]" />
            ))}
          </div>
        </section>
      )}
      <section>
        <div className="head"><h2>Plan</h2></div>
        {tasks.length ? (
          <ol className="rows">
            {tasks.map((t) => (
              <li key={t.id} className="flex items-start gap-4 p-4 sm:px-5">
                <span className="w-5 shrink-0 text-soft tabular-nums">{t.position}</span>
                <span className="min-w-0 flex-1">{t.title}{t.note && <span className="block text-sm text-soft">{t.note}</span>}</span>
                <RunStatus status={t.status} />
              </li>
            ))}
          </ol>
        ) : <p className="px-4 py-4 text-soft">No plan yet. CAD writes one when it starts building.</p>}
      </section>
      {files.length > 0 && (
        <section>
          <div className="head"><h2>Files CAD wrote</h2></div>
          <ul className="rows">
            {files.map((f) => (
              <li key={f.path}>
                <Link href={`/projects/${id}/file?path=${encodeURIComponent(f.path)}`} className="flex items-baseline justify-between gap-4 px-4 py-3 hover:bg-mat-pale sm:px-5">
                  <span className="min-w-0 truncate font-mono text-sm">{f.path}</span>
                  <span className="shrink-0 text-sm text-soft">{f.rules.length ? `${f.rules.length} ${f.rules.length === 1 ? "rule" : "rules"} of yours` : ""}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {commands.length > 0 && (
        <section>
          <div className="head"><h2>Commands CAD ran, latest first</h2></div>
          <ul className="rows">
            {commands.map((c) => (
              <li key={c.id}>
                <details>
                  <summary className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-mat-pale sm:px-5">
                    <span className="min-w-0 truncate">{c.purpose}</span>
                    <RunStatus status={c.exit_code === 0 ? "passed" : "failed"} />
                  </summary>
                  <pre className="max-h-96 overflow-auto p-4 bg-desk font-mono text-xs whitespace-pre-wrap wrap-anywhere">{`$ ${c.command}\n${c.output}\n\n${c.exit_code === null ? "Did not finish" : `Exit code ${c.exit_code}`}, ${(c.duration_ms / 1000).toFixed(1)} seconds`}</pre>
                </details>
              </li>
            ))}
          </ul>
        </section>
      )}
      {files.length > 0 && !working && <section className="space-y-3"><h2>Show it to others</h2><ShareForm id={id} link={shared && `/example/${shared}`} /></section>}
      {talks.length > 0 && (
        <section>
          <div className="head"><h2>Conversations</h2></div>
          <ul className="rows">{talks.map((t) => <li key={t.id}><Link href={`/workspace/${t.id}`} className="block truncate p-4 hover:bg-mat-pale sm:px-5">{t.title}</Link></li>)}</ul>
        </section>
      )}
    </div>
  );
}
