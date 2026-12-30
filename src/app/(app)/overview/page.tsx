import Link from "next/link";
import { MatScene } from "@/components/mascot";
import { ProjectList } from "@/components/project-list";
import { RunStatus } from "@/components/run-status";
import { query } from "@/lib/db";
import { listProjects } from "@/lib/projects";
import { listRules } from "@/lib/rules";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Overview" };

export default async function Page() {
  const user = await requireUser();
  const [projects, rules, runs] = await Promise.all([
    listProjects(user.id),
    listRules(user.id),
    query<{ id: string; conversation_id: string; instruction: string; status: string; created_at: Date }>(
      "SELECT id, conversation_id, instruction, status, created_at FROM runs WHERE user_id = $1 ORDER BY created_at DESC LIMIT 6", [user.id]),
  ]);
  const working = runs.filter((r) => r.status === "running").length;
  return (
    <div className="space-y-10">
      <section className="card overflow-hidden">
        <MatScene className="h-44 w-full sm:h-56" />
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line p-5">
          <div>
            <h1>{working ? "CAD is working" : "What are we building?"}</h1>
            <p className="text-soft">
              {rules.length ? `CAD knows ${rules.length} ${rules.length === 1 ? "rule" : "rules"} about how you work.` : "CAD does not know how you work yet. Start with a few rules."}
            </p>
          </div>
          <Link href={rules.length ? "/workspace" : "/profile"} className="btn">{rules.length ? "Open the workspace" : "Add your first rule"}</Link>
        </div>
      </section>
      <section className="space-y-3">
        <h2>Recent work</h2>
        {runs.length ? (
          <ul className="card divide-y divide-line">
            {runs.map((r) => (
              <li key={r.id}>
                <Link href={`/workspace/${r.conversation_id}`} className="flex items-center justify-between gap-4 p-4 hover:bg-mat-pale sm:px-5">
                  <span className="truncate">{r.instruction}</span><RunStatus status={r.status} />
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="text-soft">Nothing yet. Your instructions to CAD will be listed here.</p>}
      </section>
      <section className="space-y-3">
        <h2>Projects</h2>
        <ProjectList projects={projects.slice(0, 5)} />
      </section>
    </div>
  );
}
