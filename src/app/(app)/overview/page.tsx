import Link from "next/link";
import { Conversation } from "@/components/conversation";
import { ProjectList } from "@/components/project-list";
import { Same } from "@/components/moves";
import { Street } from "@/components/street";
import { one } from "@/lib/db";
import { buildsLeft } from "@/lib/limits";
import { listProjects } from "@/lib/projects";
import { listRules } from "@/lib/rules";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Build" };

export default async function Page() {
  const user = await requireUser();
  const [projects, rules, left, running] = await Promise.all([
    listProjects(user.id),
    listRules(user.id),
    buildsLeft(user.id),
    one<{ conversation_id: string; instruction: string }>("SELECT conversation_id, instruction FROM runs WHERE user_id = $1 AND status = 'running' ORDER BY created_at DESC LIMIT 1", [user.id]),
  ]);
  const learned = rules.length > 0, at = running && projects.find((p) => p.working);
  return (
    <div className="space-y-12">
      <Same name="street"><section className="plot flex rounded-[24px] min-h-[min(680px,80dvh)] flex-col items-center px-4 pt-[clamp(32px,7dvh,60px)] pb-88 sm:px-8 md:pb-80">
        <div className="absolute inset-0 -z-10 md:hidden"><Street crop="1180 0 840 1400" built={at?.total ? at.done / at.total : 0} walking={Boolean(running)} /></div>
        <div className="absolute inset-0 -z-10 max-md:hidden"><Street crop="388 40 1773 1340" built={at?.total ? at.done / at.total : 0} walking={Boolean(running)} /></div>
        <h1 className="on max-w-[18ch] text-center text-[clamp(34px,5vw,58px)] leading-[1] tracking-[-0.05em]">{running ? "CAD is working" : learned ? "What do you want to build?" : "First, show CAD how you build"}</h1>
        {running ? (
          <div className="on mt-4 flex max-w-xl flex-col items-center gap-5 text-center"><p className="line-clamp-2">{running.instruction}</p><Link href={`/workspace/${running.conversation_id}`} className="btn">Watch it</Link></div>
        ) : learned ? (
          <div className="on mt-6 w-full max-w-2xl space-y-3 text-center">
            <Conversation initial={[]} opens />
            <p>It follows your <Link href="/profile" className="font-medium text-mat-text underline underline-offset-3">{rules.length} {rules.length === 1 ? "rule" : "rules"}</Link>{left === undefined ? "" : left ? `. ${left} new ${left === 1 ? "project" : "projects"} left today` : ". No new projects left today"}</p>
          </div>
        ) : (
          <div className="on mt-4 flex max-w-xl flex-col items-center gap-5 text-center">
            <p>CAD reads projects you have already made and turns your habits into rules. It follows them in everything it builds for you.</p>
            <div className="flex flex-wrap justify-center gap-2"><Link href="/profile/github" className="btn">Learn from my GitHub</Link><Link href="/profile" className="btn btn-white">Write rules myself</Link></div>
          </div>
        )}
      </section></Same>
      {!learned && !running && (
        <section className="max-w-2xl space-y-4"><h2>Or build something right away</h2><Conversation initial={[]} opens /><p className="text-soft">It will work, but it will not look like something you made.</p></section>
      )}
      {projects.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-baseline justify-between gap-4"><h2>Your projects</h2>{projects.length > 4 && <Link href="/projects" className="font-medium text-mat-text underline underline-offset-3">See all {projects.length}</Link>}</div>
          <ProjectList projects={projects.slice(0, 4)} />
        </section>
      )}
    </div>
  );
}
