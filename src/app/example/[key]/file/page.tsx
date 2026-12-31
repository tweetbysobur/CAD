import Link from "next/link";
import { notFound } from "next/navigation";
import { Sources } from "@/components/reasons";
import { sharedFile } from "@/lib/sharing";

export const metadata = { title: "File" };
export default async function Page({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<{ path?: string | string[] }> }) {
  const { key } = await params, { path } = await searchParams;
  const file = typeof path === "string" ? await sharedFile(key, path) : undefined;
  if (!file) notFound();
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-8">
      <header className="space-y-1">
        <Link href={`/example/${key}`} className="text-mat-text underline">{file.project}</Link>
        <h1 className="font-mono text-xl tracking-normal wrap-anywhere">{file.path}</h1>
      </header>
      {file.rules.length > 0 && (
        <section className="space-y-3 rounded-[16px] bg-mat-pale p-5">
          <h2>Why it is written this way</h2>
          <ul className="space-y-3">{file.rules.map((r) => <li key={r.statement}><p>{r.statement}</p><Sources evidence={r.evidence} /></li>)}</ul>
        </section>
      )}
      <pre className="overflow-x-auto rounded-[16px] bg-desk p-5 font-mono text-[13px] leading-relaxed" tabIndex={0} aria-label={`Contents of ${file.path}`}>{file.content}</pre>
    </div>
  );
}
