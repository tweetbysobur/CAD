import Link from "next/link";
import { notFound } from "next/navigation";
import { BoxForm } from "@/components/forms";
import { Street } from "@/components/street";
import { Refresh } from "@/components/refresh";
import { BoxError, boxFolder, boxReady, type BoxFolder } from "@/lib/learn/box";
import { isOwner, lastLearning, MAX_DOCUMENTS } from "@/lib/learn/learn";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Learn from Box" };

export default async function Page({ searchParams }: { searchParams: Promise<{ folder?: string | string[] }> }) {
  const user = await requireUser();
  if (!(await isOwner(user.id))) notFound();
  const { folder: asked } = await searchParams;
  const learning = await lastLearning(user.id, "box");

  if (learning?.status === "running") {
    return (
      <div className="space-y-6">
        <Refresh />
        <h1>CAD is learning how you work</h1>
        <div className="plot flex min-h-96 items-start p-4 sm:p-6" role="status"><div className="absolute inset-0 -z-10"><Street crop="388 379 1773 933" built={0} walking /></div><div className="on sheet px-5 py-3"><p className="font-medium">{learning.step || "Starting"}</p><p className="text-soft">You can close this page.</p></div></div>
      </div>
    );
  }

  let folder: BoxFolder | undefined, problem = "";
  if (!boxReady()) problem = "Box is not connected to this CAD yet.";
  else {
    try {
      folder = await boxFolder(typeof asked === "string" ? asked : "0");
    } catch (error) {
      if (!(error instanceof BoxError)) throw error;
      problem = error.message;
    }
  }
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1>Learn from Box</h1>
        <p className="max-w-prose text-soft">Choose the briefs and guides that say how you like things done. CAD reads them, never changes them, and keeps only the rules with a link to each document.</p>
      </header>
      {learning && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-mat-pale p-4 sm:px-5">
          <p className="font-medium">{learning.status === "done" ? `CAD found ${learning.found} new ${learning.found === 1 ? "rule" : "rules"} in Box.` : "The last reading failed."}</p>
          {learning.notes.map((n, i) => <p key={i} className="text-bad">{n}</p>)}
          <Link href="/profile" className="btn">See your rules</Link>
        </section>
      )}
      {problem && <p className="text-bad">{problem}</p>}
      {folder && (
        <section className="space-y-4">
          <h2>{folder.name}</h2>
          {folder.parent && <Link href={`/profile/box?folder=${folder.parent}`} className="text-mat-text underline">Back to the folder above</Link>}
          {folder.folders.length > 0 && (
            <ul className="rows" aria-label="Folders">
              {folder.folders.map((f) => <li key={f.id}><Link href={`/profile/box?folder=${f.id}`} className="flex min-h-12 items-center justify-between gap-4 px-4 py-2 font-medium hover:bg-mat-pale sm:px-5"><span className="min-w-0 truncate">{f.name}</span><span className="shrink-0 text-sm font-normal text-soft">Folder</span></Link></li>)}
            </ul>
          )}
          {folder.files.length > 0 ? <BoxForm key={folder.id} files={folder.files} most={MAX_DOCUMENTS} /> : <p className="text-soft">There are no documents CAD can read in this folder. Add a .md or .txt file in Box, then refresh.</p>}
          {folder.others > 0 && <p className="text-sm text-soft">{folder.others} other {folder.others === 1 ? "file is" : "files are"} not shown. CAD reads .md and .txt files up to 120 KB.</p>}
        </section>
      )}
    </div>
  );
}
