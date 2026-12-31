import Link from "next/link";
import { AddRuleForm, RuleRow } from "@/components/forms";
import { boxReady } from "@/lib/learn/box";
import { isOwner } from "@/lib/learn/learn";
import { listProjects } from "@/lib/projects";
import { CATEGORIES, listRules, type Category, type Rule } from "@/lib/rules";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Your rules" };
const STANDING: Record<Rule["kind"], string> = { stated: "Your own words", observed: "Seen in your work", inferred: "From one place, so check it", project: "One project only", temporary: "For now" };

export default async function Page() {
  const user = await requireUser();
  const [rules, projects] = await Promise.all([listRules(user.id), listProjects(user.id)]);
  const box = boxReady() && (await isOwner(user.id));
  const names = new Map(projects.map((p) => [p.id, p.name]));
  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex-1 basis-72 space-y-2">
        <h1>Your rules</h1>
        <p className="max-w-prose text-soft">{rules.length ? `CAD follows these ${rules.length} ${rules.length === 1 ? "rule" : "rules"} when it builds for you.` : "CAD has no rules from you yet. Let it read your work, or write the first one yourself."} Correct or remove any of them. You can also just tell CAD how you like to work.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/profile/github" className="btn">Learn from GitHub</Link>
          {box && <Link href="/profile/box" className="btn btn-quiet">Learn from Box</Link>}
        </div>
      </header>
      <AddRuleForm categories={Object.entries(CATEGORIES)} />
      {(Object.keys(CATEGORIES) as Category[]).map((c) => {
        const own = rules.filter((r) => r.category === c);
        return own.length > 0 && (
          <section key={c}>
            <div className="head"><h2>{CATEGORIES[c]}</h2><span className="tabular-nums">{own.length}</span></div>
            <ul className="rows">
              {own.map((r) => (
                <RuleRow key={`${r.id}-${r.statement}`} rule={{
                  id: r.id, statement: r.statement, evidence: r.evidence, learned: r.kind === "observed" || r.kind === "inferred",
                  standing: r.project_id ? `Only for ${names.get(r.project_id)}` : STANDING[r.kind],
                }} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
