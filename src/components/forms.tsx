"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { addRuleAction, buildProjectAction, correctRuleAction, keepRuleAction, learnAction, registerAction, signInAction, runAppAction, type FormState, shareAction } from "@/app/actions";

function Problem({ state }: { state: FormState }) {
  return <p role="alert" className="text-bad empty:hidden">{state.problem}</p>;
}
function Field({ label, hint, ...input }: { label: string; hint?: string } & React.ComponentProps<"input">) {
  return (
    <label className="block space-y-1.5">
      <span className="font-medium">{label}</span>
      <input className="field" {...input} />
      {hint && <span className="block text-sm text-soft">{hint}</span>}
    </label>
  );
}

/** A plain link: the address sets a cookie and leaves for GitHub, so Next.js must not load it ahead of time. */
export const GitHubButton = ({ children }: { children: React.ReactNode }) => (
  <a href="/api/github/go" className="btn min-h-12 w-full gap-2.5">
    <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.580 0 0 3.580 0 8c0 3.540 2.290 6.530 5.470 7.590.400.070.550-.170.550-.380 0-.190-.010-.820-.010-1.490-2.010.370-2.530-.490-2.690-.940-.090-.230-.480-.940-.820-1.130-.280-.150-.680-.520-.010-.530.630-.010 1.080.580 1.230.820.720 1.210 1.870.870 2.330.660.070-.520.280-.870.510-1.070-1.780-.200-3.640-.890-3.640-3.950 0-.870.310-1.590.820-2.150-.080-.200-.360-1.020.080-2.120 0 0 .670-.210 2.200.820.640-.180 1.320-.270 2-.270s1.360.090 2 .270c1.530-1.040 2.200-.820 2.200-.820.440 1.100.160 1.920.080 2.120.510.560.820 1.270.820 2.150 0 3.070-1.870 3.750-3.650 3.950.290.250.540.730.540 1.480 0 1.070-.010 1.930-.010 2.200 0 .210.150.460.550.380A8.010 8.010 0 0 0 16 8c0-4.420-3.580-8-8-8z" /></svg>
    {children}
  </a>
);

export function SignInForm({ join = true }: { /** Offer to make an account with an email. */ join?: boolean }) {
  const [state, action, busy] = useActionState(signInAction, {});
  return (
    <form action={action} className="space-y-4">
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      <Problem state={state} />
      <button className="btn w-full" disabled={busy}>{busy ? "Signing in" : "Sign in"}</button>
      {join && <p className="text-soft">New here? <Link href="/register" className="text-mat-text underline">Create an account</Link></p>}
    </form>
  );
}

export function RegisterForm({ needsCode }: { needsCode: boolean }) {
  const [state, action, busy] = useActionState(registerAction, {});
  return (
    <form action={action} className="space-y-4">
      <Field label="Name" name="name" autoComplete="name" required maxLength={80} defaultValue={state.values?.name} />
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} />
      <Field label="Password" name="password" type="password" autoComplete="new-password" required minLength={10} hint="At least 10 characters" />
      {needsCode && <Field label="Invite code" name="code" autoComplete="off" required hint="This CAD is open by invitation" />}
      <Problem state={state} />
      <button className="btn w-full" disabled={busy}>{busy ? "Creating your account" : "Create account"}</button>
      <p className="text-soft">Have an account? <Link href="/sign-in" className="text-mat-text underline">Sign in</Link></p>
    </form>
  );
}

export function AddRuleForm({ categories }: { categories: [string, string][] }) {
  const [state, action, busy] = useActionState(addRuleAction, {});
  return (
    <form action={action} className="grid gap-4 px-5 pt-1 pb-5 sm:grid-cols-[180px_1fr_auto] sm:items-end">
      <label className="block space-y-1.5">
        <span className="font-medium">About</span>
        <select name="category" className="field" defaultValue={state.values?.category ?? "code"}>
          {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <Field label="Rule" name="statement" required minLength={3} maxLength={400} placeholder="Name React files in kebab-case" defaultValue={state.values?.statement} />
      <button className="btn" disabled={busy}>Add rule</button>
      <div className="sm:col-span-3 empty:hidden">{state.problem && <Problem state={state} />}</div>
    </form>
  );
}

export function RuleRow({ rule }: { rule: { id: string; statement: string; standing: string; evidence: { label: string; url?: string }[]; learned: boolean } }) {
  const [editing, setEditing] = useState(false);
  const [state, action, busy] = useActionState(async (previous: FormState, form: FormData) => {
    const next = await correctRuleAction(previous, form);
    if (!next.problem) setEditing(false);
    return next;
  }, {});
  const first = rule.evidence[0];
  const [going, setGoing] = useState(false);
  const waiting = useRef(false), router = useRouter();
  const [stuck, setStuck] = useState(false);
  // The rule stays on the server while it can still be brought back. Leaving the page removes it at once.
  useEffect(() => {
    if (!going) return;
    waiting.current = true;
    const remove = async () => {
      if (!waiting.current) return;
      waiting.current = false;
      const answer = await fetch(`/api/rules/${rule.id}/remove`, { method: "POST", keepalive: true }).catch(() => undefined);
      if (answer?.ok) router.refresh(); else { setGoing(false); setStuck(true); }
    };
    const timer = setTimeout(remove, 6000);
    addEventListener("pagehide", remove);
    return () => { clearTimeout(timer); removeEventListener("pagehide", remove); void remove(); };
  }, [going, rule.id]);
  const undo = () => { waiting.current = false; setGoing(false); };
  if (editing) {
    return (
      <li className="settle py-5">
        <form action={action} className="space-y-3">
          <input type="hidden" name="id" value={rule.id} />
          <Field label="Correct this rule" name="statement" defaultValue={rule.statement} required minLength={3} maxLength={400} autoFocus />
          <Problem state={state} />
          <div className="flex gap-2">
            <button className="btn" disabled={busy}>Save</button>
            <button type="button" className="btn btn-quiet" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      </li>
    );
  }
  return (
    <li>
      <div className={`fold ${going ? "shut" : ""}`} inert={going}><div><div className="grid items-start gap-x-6 gap-y-1 py-5 md:grid-cols-[1fr_auto]">
      <div className="min-w-0">
        <p className="mb-1 text-[17px] leading-snug font-medium tracking-[-0.01em] text-pretty wrap-anywhere">{rule.statement}</p>
        <div className="flex flex-wrap items-baseline gap-x-2 text-[15px] text-soft">
          {rule.standing && <span key={rule.standing} className="settle">{rule.standing}{first ? "." : ""}</span>}{first && <Proof {...first} />}
        </div>
        {rule.evidence.length > 1 && (
          <details className="answer mt-1 text-[15px]">
            <summary className="more">{rule.evidence.length - 1} more {rule.evidence.length === 2 ? "place" : "places"}</summary>
            <ul className="space-y-1 py-1.5 wrap-anywhere text-soft">{rule.evidence.slice(1).map((e, i) => <li key={i}><Proof {...e} /></li>)}</ul>
          </details>
        )}
      </div>
      <div className="-ml-2.5 flex md:ml-0">
        {rule.learned && <form action={keepRuleAction}><input type="hidden" name="id" value={rule.id} /><button className="btn btn-text">Keep</button></form>}
        <button className="btn btn-text" onClick={() => setEditing(true)}>Correct</button>
        <button className="btn btn-text" onClick={() => { setStuck(false); setGoing(true); }}>Remove</button>
      </div>
      {stuck && <p role="alert" className="text-bad">CAD could not remove this rule. Try again.</p>}
      </div></div></div>
      <div className={`fold ${going ? "" : "shut"}`} inert={!going}><div><p role="status" className="flex items-center justify-between gap-4 py-2 text-soft">{going && <><span className="min-w-0 truncate">Removed: {rule.statement}</span><button className="btn btn-text shrink-0" onClick={undo}>Undo</button></>}</p></div></div>
    </li>
  );
}

const Proof = ({ label, url }: { label: string; url?: string }) => url ? <a href={url} target="_blank" rel="noreferrer" className="text-mat-text underline decoration-line underline-offset-4 transition-colors duration-150 hover:decoration-mat wrap-anywhere">{label}</a> : <span>{label}</span>;

export function LearnForm({ repos, username, most }: { repos: { name: string; about: string; chosen: boolean }[]; username?: string; most: number }) {
  const [state, action, busy] = useActionState(learnAction, {});
  const [chosen, setChosen] = useState(() => new Set(repos.filter((r) => r.chosen).map((r) => r.name)));
  return (
    <form action={action} className="space-y-4">
      {username && <input type="hidden" name="username" value={username} />}
      <ul className="rows">
        {repos.map((r) => (
          <li key={r.name}>
            <label className="flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2 hover:bg-mat-pale sm:px-4">
              <input type="checkbox" name="repo" value={r.name} checked={chosen.has(r.name)} className="size-5 accent-mat"
                onChange={(e) => setChosen((old) => { const next = new Set(old); if (e.target.checked) next.add(r.name); else next.delete(r.name); return next; })} />
              <span className="min-w-0 flex-1 truncate font-medium">{r.name.split("/")[1]}</span>
              <span className="shrink-0 text-sm text-soft">{r.about}</span>
            </label>
          </li>
        ))}
      </ul>
      {chosen.size > most && <p className="text-bad">Choose up to {most}. You have {chosen.size}.</p>}
      <Problem state={state} />
      <button className="btn" disabled={busy || !chosen.size || chosen.size > most}>{busy ? "Starting" : `Learn from ${chosen.size} ${chosen.size === 1 ? "repository" : "repositories"}`}</button>
    </form>
  );
}

export function BuildButton({ id, started = false, quiet = false }: { id: string; started?: boolean; quiet?: boolean }) {
  const [state, action, busy] = useActionState(buildProjectAction, {});
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <button className={quiet ? "btn btn-quiet" : "btn"} disabled={busy}>{busy ? "Starting" : started ? "Finish the build" : "Build it"}</button>
      <Problem state={state} />
    </form>
  );
}

export function RunAppButton({ id }: { id: string }) {
  const [state, action, busy] = useActionState(runAppAction, {});
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <button className="btn btn-quiet" disabled={busy}>{busy ? "Starting the app" : "Run this app"}</button>
      <Problem state={state} />
    </form>
  );
}

export function ShareForm({ id, link }: { id: string; link?: string }) {
  const [state, action, busy] = useActionState(shareAction, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      {link
        ? <p>Anyone with this link can read this project: <a href={link} className="text-mat-text underline wrap-anywhere">{link}</a></p>
        : <p className="max-w-prose">Make a read only page of this project: the idea, pictures, files, command results, and the rules behind each choice. Sources in private repositories are left out. The files and results are shown as they are, so read the page before you send the link.</p>}
      <div className="flex flex-wrap gap-2">
        <button className={link ? "btn btn-quiet" : "btn"} name="then" value={link ? "stop" : "share"} disabled={busy}>{busy ? "Working" : link ? "Stop sharing" : "Share this project"}</button>
      </div>
      <Problem state={state} />
    </form>
  );
}
