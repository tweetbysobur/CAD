import { ProjectForm } from "@/components/forms";
import { ProjectList } from "@/components/project-list";
import { listProjects } from "@/lib/projects";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Projects" };
export default async function Page() {
  const projects = await listProjects((await requireUser()).id);
  return (
    <div className="space-y-8">
      <h1>Projects</h1>
      {projects.length > 0 && <ProjectList projects={projects} />}
      <section className="space-y-3"><h2>New project</h2><ProjectForm /></section>
    </div>
  );
}
