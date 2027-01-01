import { headers } from "next/headers";
import { GitHubButton } from "@/components/forms";
import { githubLogin } from "@/lib/auth";
import { githubSignIn, manifest } from "@/lib/github-sign-in";
import { isOwner } from "@/lib/learn/learn";
import { said } from "@/lib/say";
import { requireUser, sessionMark } from "@/lib/session";

export const metadata = { title: "Your account" };

export default async function Page() {
  const user = await requireUser();
  const [owner, login, on, problem, mark, head] = await Promise.all([isOwner(user.id), githubLogin(user.id), githubSignIn(), said(), sessionMark(), headers()]);
  const host = head.get("x-forwarded-host") ?? head.get("host") ?? "";
  const origin = `${/^localhost(:|$)/.test(host) ? "http" : "https"}://${host}`;
  return (
    <div className="max-w-xl space-y-8">
      <h1>Your account</h1>
      {problem && <p role="alert" className="text-bad">{problem}</p>}
      <dl className="rows">
        <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-6 px-1 py-2"><dt className="text-soft">Name</dt><dd className="font-medium wrap-anywhere">{user.name}</dd></div>
        <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-6 px-1 py-2"><dt className="text-soft">GitHub</dt><dd className="font-medium wrap-anywhere">{login ?? "Not connected"}</dd></div>
      </dl>
      {on && !login && (
        <section className="space-y-4">
          <p className="text-soft">Connect GitHub and you can sign in with it next time. CAD sees your public profile and nothing else.</p>
          <div className="max-w-sm"><GitHubButton>Connect GitHub</GitHubButton></div>
        </section>
      )}
      {!on && owner && (
        <section className="space-y-4 rounded-[20px] bg-desk p-5 sm:p-6">
          <h2>Let people join with GitHub</h2>
          <p className="text-soft">Today anyone can join with an email that nobody checks. Press the button, then press Create on GitHub. After that, new people can join only with a GitHub account.</p>
          <form method="post" action={`https://github.com/settings/apps/new?state=${mark}`}>
            <input type="hidden" name="manifest" value={manifest(origin)} />
            <button className="btn">Turn on GitHub sign-in</button>
          </form>
        </section>
      )}
    </div>
  );
}
