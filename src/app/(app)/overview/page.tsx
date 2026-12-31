import Link from "next/link";
import { Conversation } from "@/components/conversation";
import { Mascot } from "@/components/mascot";
import { ProjectList } from "@/components/project-list";
import { one } from "@/lib/db";
import { listProjects } from "@/lib/projects";
import { listRules } from "@/lib/rules";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Build" };

export default async function Page() {
  const user = await requireUser();
  const [projects, rules, running] = await Promise.all([
    listProjects(user.id),
    listRules(user.id),
    one<{ conversation_id: string; instruction: string }>("SELECT conversation_id, instruction FROM runs WHERE user_id = $1 AND status = 'running' ORDER BY created_at DESC LIMIT 1", [user.id]),
  ]);
  const learned = rules.length > 0;
  return (
    <div className="space-y-14">
      {running && (
        <Link href={`/workspace/${running.conversation_id}`} className="card flex items-end gap-4 px-5 pt-3 hover:bg-mat-pale">
          <Mascot height={64} walking />
          <span className="min-w-0 flex-1 self-center pb-3"><span className="block font-medium">CAD is working</span><span className="block truncate text-soft">{running.instruction}</span></span>
          <span className="shrink-0 self-center pb-3 text-mat-text underline">Watch</span>
        </Link>
      )}
      {!learned && (
        <section className="space-y-4">
          <h1>First, show CAD how you build</h1>
          <p className="max-w-prose text-soft">CAD reads projects you have already made and turns your habits into rules. It then follows them in everything it builds for you.</p>
          <div className="flex flex-wrap gap-2"><Link href="/profile/github" className="btn">Learn from my GitHub</Link><Link href="/profile" className="btn btn-quiet">Write rules myself</Link></div>
        </section>
      )}
      <section className="space-y-4">
        {learned ? <h1>What do you want to build?</h1> : <h2>Or build something right away</h2>}
        <Conversation initial={[]} opens />
        <p className="text-soft">{learned
          ? <>CAD will plan it, write it, run it and check it in a browser, following <Link href="/profile" className="text-mat-text underline">{rules.length} {rules.length === 1 ? "rule" : "rules"} of yours</Link>.</>
          : "It will work, but it will not look like something you made."}</p>
      </section>
      {projects.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-baseline justify-between gap-4"><h2>Your projects</h2>{projects.length > 4 && <Link href="/projects" className="text-mat-text underline">See all {projects.length}</Link>}</div>
          <ProjectList projects={projects.slice(0, 4)} />
        </section>
      )}
    </div>
  );
}
