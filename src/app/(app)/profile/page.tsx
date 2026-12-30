import Link from "next/link";
import { AddRuleForm, RuleRow } from "@/components/forms";
import { listProjects } from "@/lib/projects";
import { CATEGORIES, listRules, type Category, type Rule } from "@/lib/rules";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Your profile" };
const STANDING: Record<Rule["kind"], string> = { stated: "Your own words", observed: "Seen in your work", inferred: "From one place, so check it", project: "One project only", temporary: "For now" };

export default async function Page() {
  const user = await requireUser();
  const [rules, projects] = await Promise.all([listRules(user.id), listProjects(user.id)]);
  const names = new Map(projects.map((p) => [p.id, p.name]));
  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex-1 basis-72 space-y-2">
        <h1>Your profile</h1>
        <p className="max-w-prose text-soft">These are the rules CAD follows when it works for you. Correct or remove any of them. CAD also adds one when you tell it how you like to work.</p>
        </div>
        <Link href="/profile/github" className="btn">Learn from GitHub</Link>
      </header>
      <AddRuleForm categories={Object.entries(CATEGORIES)} />
      {(Object.keys(CATEGORIES) as Category[]).map((c) => {
        const own = rules.filter((r) => r.category === c);
        return own.length > 0 && (
          <section key={c} className="space-y-3">
            <h2>{CATEGORIES[c]}</h2>
            <ul className="card divide-y divide-line">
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
