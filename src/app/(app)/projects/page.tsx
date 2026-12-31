import Link from "next/link";
import { ProjectList } from "@/components/project-list";
import { listProjects } from "@/lib/projects";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Projects" };
export default async function Page() {
  const projects = await listProjects((await requireUser()).id);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1>Projects</h1><Link href="/overview" className="btn">Build something new</Link></div>
      {projects.length ? <ProjectList projects={projects} /> : <p className="text-soft">Each app CAD builds for you will be here, with its files and test results.</p>}
    </div>
  );
}
