import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getFile } from "@/lib/building";
import { getProject } from "@/lib/projects";
import { requireUser } from "@/lib/session";

export const metadata = { title: "File" };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ path?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const { path } = await searchParams;
  if (!path || !z.uuid().safeParse(id).success) notFound();
  const [project, file] = await Promise.all([getProject(user.id, id), getFile(user.id, id, path)]);
  if (!project || !file) notFound();
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <Link href={`/projects/${id}`} className="text-mat-text underline">{project.name}</Link>
        <h1 className="font-mono text-xl tracking-normal wrap-anywhere">{file.path}</h1>
      </header>
      {file.rules.length > 0 && (
        <section className="space-y-3 rounded-[16px] bg-mat-pale p-5">
          <h2>Why it is written this way</h2>
          <ul className="space-y-3">
            {file.rules.map((r) => (
              <li key={r.statement}>
                <p>{r.statement}</p>
                <p className="flex flex-wrap gap-x-4 text-sm text-soft">{r.evidence.slice(0, 4).map((e, i) => e.url ? <a key={i} href={e.url} target="_blank" rel="noreferrer" className="text-mat-text underline">{e.label}</a> : <span key={i}>{e.label}</span>)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <pre className="overflow-x-auto rounded-[16px] bg-desk p-5 font-mono text-[13px] leading-relaxed" tabIndex={0} aria-label={`Contents of ${file.path}`}>{file.content}</pre>
    </div>
  );
}
