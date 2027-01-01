import { headers } from "next/headers";
import Link from "next/link";
import { GitHubButton } from "@/components/forms";
import { Icon } from "@/components/icons";
import { Street } from "@/components/street";
import { githubLogin } from "@/lib/auth";
import { githubSignIn, manifest } from "@/lib/github-sign-in";
import { isOwner } from "@/lib/learn/learn";
import { buildsLeft } from "@/lib/limits";
import { listProjects } from "@/lib/projects";
import { listRules } from "@/lib/rules";
import { said } from "@/lib/say";
import { requireUser, sessionMark } from "@/lib/session";

export const metadata = { title: "Your account" };

export default async function Page() {
  const user = await requireUser();
  const [owner, login, on, problem, mark, head, rules, projects, left] = await Promise.all([isOwner(user.id), githubLogin(user.id), githubSignIn(), said(), sessionMark(), headers(), listRules(user.id), listProjects(user.id), buildsLeft(user.id)]);
  const host = head.get("x-forwarded-host") ?? head.get("host") ?? "";
  const origin = `${/^localhost(:|$)/.test(host) ? "http" : "https"}://${host}`;
  const row = "flex min-h-16 items-center justify-between gap-6 py-3", joined = user.email.endsWith("@users.noreply.github.com");
  return (
    <div className="space-y-9">
      <h1 className="wrap-anywhere">{user.name}</h1>
      <div className="plot aspect-[16/7] max-h-80 w-full rounded-[24px] sm:aspect-[16/5]"><Street crop="388 547 1773 747" built={1} align="xMidYMid" /></div>
      {problem && <p role="alert" className="text-bad">{problem}</p>}
      <div className="grid gap-x-14 gap-y-10 lg:grid-cols-2">
        <section className="space-y-3">
          <h2>How you sign in</h2>
          <ul className="rows">
            {!joined && <li className={row}><span className="text-soft">Email</span><span className="min-w-0 truncate font-medium">{user.email}</span></li>}
            <li className={row}><span className="text-soft">GitHub</span>{login ? <a href={`https://github.com/${login}`} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-1.5 font-medium text-mat-text"><span className="truncate">{login}</span><Icon name="open" size={16} /></a> : <span className="font-medium">Not connected</span>}</li>
          </ul>
          {on && !login && <div className="space-y-4 pt-3"><p className="max-w-prose text-soft">Connect GitHub and you can sign in with it next time. CAD sees your public profile and nothing else.</p><div className="max-w-xs"><GitHubButton>Connect GitHub</GitHubButton></div></div>}
        </section>
        <section className="space-y-3">
          <h2>What CAD has of yours</h2>
          <ul className="rows">
            <li><Link href="/profile" className={`${row} transition-colors duration-150 hover:text-mat-text`}><span className="text-soft">Rules</span><span className="font-medium tabular-nums">{rules.length}</span></Link></li>
            <li><Link href="/projects" className={`${row} transition-colors duration-150 hover:text-mat-text`}><span className="text-soft">Projects</span><span className="font-medium tabular-nums">{projects.length}</span></Link></li>
            <li className={row}><span className="text-soft">New projects left today</span><span className="font-medium tabular-nums">{left ?? "No limit"}</span></li>
          </ul>
        </section>
      </div>
      {!on && owner && (
        <section className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5 rounded-[24px] bg-desk p-5 sm:p-7">
          <div className="max-w-prose flex-1 basis-80 space-y-2"><h2>Let people join with GitHub</h2><p className="text-soft">Today anyone can join with an email that nobody checks. Press the button, then press Create on GitHub. After that, new people can join only with a GitHub account.</p></div>
          <form method="post" action={`https://github.com/settings/apps/new?state=${mark}`}>
            <input type="hidden" name="manifest" value={manifest(origin)} />
            <button className="btn">Turn on GitHub sign-in</button>
          </form>
        </section>
      )}
    </div>
  );
}
