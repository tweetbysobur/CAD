import Link from "next/link";
import { LearnForm } from "@/components/forms";
import { Refresh } from "@/components/refresh";
import { Street } from "@/components/street";
import { GitHubError, githubReady, type Repo } from "@/lib/learn/github";
import { isOwner, lastLearning, MAX_REPOS, reposFor } from "@/lib/learn/learn";
import { githubLogin } from "@/lib/auth";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Learn from GitHub" };

export default async function Page({ searchParams }: { searchParams: Promise<{ username?: string }> }) {
  const user = await requireUser();
  const [learning, owner, login] = await Promise.all([lastLearning(user.id), isOwner(user.id), githubLogin(user.id)]);
  const username = (await searchParams).username?.trim() || (owner ? undefined : login);

  if (learning?.status === "running") {
    return (
      <div className="space-y-6">
        <Refresh />
        <h1>CAD is learning how you work</h1>
        <div className="plot flex min-h-96 items-start rounded-[24px] p-4 sm:p-6" role="status"><div className="absolute inset-0 -z-10"><Street crop="388 379 1773 933" built={0} walking /></div><div className="on sheet px-5 py-3"><p className="text-lg font-semibold tracking-[-0.02em]">{learning.step || "Starting"}</p><p className="text-soft">You can close this page.</p></div></div>
      </div>
    );
  }

  let repos: Repo[] = [], problem = "";
  if (!githubReady()) problem = "GitHub is not connected to this CAD yet.";
  else if (owner || username) {
    try {
      repos = await reposFor(user.id, username);
      if (!repos.length) problem = "There are no repositories to learn from here.";
    } catch (error) {
      if (!(error instanceof GitHubError)) throw error;
      problem = error.message;
    }
  }
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1>Learn from GitHub</h1>
        <p className="max-w-prose text-soft">CAD reads the repositories you choose and never changes them. It looks for habits that at least two of them share, and for rules you wrote down yourself. It keeps the rules and links to the lines, not your code.</p>
      </header>
      {learning && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-mat-pale p-4 sm:px-5">
          <p className="font-medium">{learning.status === "done" ? `CAD found ${learning.found} new ${learning.found === 1 ? "rule" : "rules"} in ${learning.repos.length} ${learning.repos.length === 1 ? "repository" : "repositories"}.` : "The last reading failed."}</p>
          {learning.notes.map((n) => <p key={n} className="text-bad">{n}</p>)}
          <Link href="/profile" className="btn">See your rules</Link>
        </section>
      )}
      {(!owner || username) && (
        <form className="flex flex-wrap items-end gap-3">
          <label className="block flex-1 basis-60 space-y-1.5"><span className="font-medium">GitHub username</span><input name="username" className="field" defaultValue={username} required maxLength={39} autoCapitalize="none" autoComplete="off" spellCheck={false} /></label>
          <button className="btn btn-quiet">Show public repositories</button>
        </form>
      )}
      {problem && <p className="text-bad">{problem}</p>}
      {repos.length > 0 && (
        <section className="space-y-3">
          <h2>{learning ? "Learn again" : `Choose up to ${MAX_REPOS}`}</h2>
          <LearnForm key={username ?? ""} most={MAX_REPOS} username={username} repos={repos.map((r) => ({
            name: r.fullName, about: [r.private ? "Private" : "", r.language ?? ""].filter(Boolean).join(", "),
            // Private repositories are the person's own choice, never a default.
            chosen: learning ? learning.repos.includes(r.fullName) : !r.private && repos.filter((x) => !x.private).indexOf(r) < 8,
          }))} />
        </section>
      )}
    </div>
  );
}
