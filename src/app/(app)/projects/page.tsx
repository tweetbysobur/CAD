import Link from "next/link";
import { ProjectList } from "@/components/project-list";
import { Street } from "@/components/street";
import { listProjects } from "@/lib/projects";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Projects" };
export default async function Page() {
  const projects = await listProjects((await requireUser()).id);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1>Your projects</h1><Link href="/overview" className="btn">Build something new</Link></div>
      {projects.length ? <ProjectList projects={projects} /> : <div className="plot flex min-h-96 rounded-[24px] items-start p-6"><div className="absolute inset-0 -z-10"><Street crop="388 379 1773 933" built={0} /></div><p className="on max-w-[34ch] text-lg font-medium">Nothing on your street yet. Each app CAD builds for you will be here, with its files and test results.</p></div>}
    </div>
  );
}
