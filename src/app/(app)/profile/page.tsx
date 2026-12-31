import Link from "next/link";
import { AddRuleForm, RuleRow } from "@/components/forms";
import { Icon } from "@/components/icons";
import { listProjects } from "@/lib/projects";
import { CATEGORIES, listRules, type Category, type Rule } from "@/lib/rules";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Your rules" };
const STANDING: Record<Rule["kind"], string> = { stated: "Your own words", observed: "", inferred: "From one place, so check it", project: "One project only", temporary: "For now" };

export default async function Page() {
  const user = await requireUser();
  const [rules, projects] = await Promise.all([listRules(user.id), listProjects(user.id)]);
  const names = new Map(projects.map((p) => [p.id, p.name]));
  const groups = (Object.keys(CATEGORIES) as Category[]).map((c) => [c, rules.filter((r) => r.category === c)] as const).filter(([, own]) => own.length);
  return (
    <div className="space-y-9">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex-1 basis-80 space-y-2.5">
          <h1>{rules.length ? <><span className="text-mat-text tabular-nums">{rules.length}</span> {rules.length === 1 ? "rule" : "rules"} from you</> : "Your rules"}</h1>
          <p className="max-w-prose text-[17px] text-soft">{rules.length ? "CAD follows these when it builds for you. Correct or remove any of them." : "CAD has no rules from you yet. Let it read your work, or write the first one yourself."}</p>
        </div>
        <Link href="/profile/github" className="btn">Learn from GitHub</Link>
      </header>
      <details className="answer group rounded-[20px] bg-desk" open={!rules.length}>
        <summary className="flex min-h-15 list-none items-center gap-3 px-5 text-[17px] font-semibold tracking-[-0.02em] [&::-webkit-details-marker]:hidden"><Icon name="plus" className="text-mat-text transition-transform duration-200 group-open:rotate-45" />Write a rule yourself</summary>
        <AddRuleForm categories={Object.entries(CATEGORIES)} />
      </details>
      <div className="gap-14 lg:grid lg:grid-cols-[190px_minmax(0,1fr)]">
        {groups.length > 1 && (
          <nav aria-label="Kinds of rules" className="sticky top-6 max-lg:hidden lg:self-start">
            <ul>{groups.map(([c, own]) => <li key={c}><a href={`#${c}`} className="flex min-h-10 items-center justify-between gap-3 text-soft transition-colors duration-150 hover:text-mat-text"><span>{CATEGORIES[c]}</span><span className="text-sm tabular-nums">{own.length}</span></a></li>)}</ul>
          </nav>
        )}
        <div className="min-w-0 space-y-12">
          {groups.map(([c, own]) => (
            <section key={c} id={c} className="scroll-mt-16 space-y-2 lg:scroll-mt-6">
              <h2>{CATEGORIES[c]}</h2>
              <ul className="rows">
                {own.map((r) => (
                  <RuleRow key={`${r.id}-${r.statement}`} rule={{
                    id: r.id, statement: r.statement, evidence: r.evidence, learned: r.kind === "observed" || r.kind === "inferred",
                    standing: r.project_id ? `Only for ${names.get(r.project_id)}` : STANDING[r.kind],
                  }} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
