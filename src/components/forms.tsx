"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { addRuleAction, buildProjectAction, correctRuleAction, keepRuleAction, learnAction, learnFromBoxAction, registerAction, removeRuleAction, signInAction, runAppAction, type FormState, shareAction } from "@/app/actions";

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

export function SignInForm() {
  const [state, action, busy] = useActionState(signInAction, {});
  return (
    <form action={action} className="space-y-4">
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      <Problem state={state} />
      <button className="btn w-full" disabled={busy}>{busy ? "Signing in" : "Sign in"}</button>
      <p className="text-soft">New here? <Link href="/register" className="text-mat-text underline">Create an account</Link></p>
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
      {needsCode && <Field label="Invite code" name="code" autoComplete="off" required hint="CAD is open by invitation for now" />}
      <Problem state={state} />
      <button className="btn w-full" disabled={busy}>{busy ? "Creating your account" : "Create account"}</button>
      <p className="text-soft">Have an account? <Link href="/sign-in" className="text-mat-text underline">Sign in</Link></p>
    </form>
  );
}

export function AddRuleForm({ categories }: { categories: [string, string][] }) {
  const [state, action, busy] = useActionState(addRuleAction, {});
  return (
    <form action={action} className="grid gap-4 rounded-[16px] bg-desk p-4 sm:grid-cols-[180px_1fr_auto] sm:items-end sm:p-5">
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
  if (editing) {
    return (
      <li className="py-4">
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
    <li className="grid items-start gap-x-6 gap-y-1 px-1 py-4 sm:px-4 md:grid-cols-[1fr_auto]">
      <div className="min-w-0">
        <p className="text-base leading-snug font-medium wrap-anywhere">{rule.statement}</p>
        <p className="text-sm text-soft">{rule.standing}. {rule.evidence[0]?.label}{rule.evidence[0]?.url && <>. <Proof {...rule.evidence[0]} /></>}</p>
        {rule.evidence.length > 1 && (
          <details className="mt-1 text-sm">
            <summary className="w-fit text-mat-text">See where this comes from</summary>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 wrap-anywhere text-soft">{rule.evidence.slice(rule.evidence[0]?.url ? 0 : 1).map((e, i) => <li key={i}>{e.url ? <a href={e.url} target="_blank" rel="noreferrer" className="text-mat-text underline">{e.label}</a> : e.label}</li>)}</ul>
          </details>
        )}
      </div>
      <div className="-ml-2.5 flex md:ml-0">
        {rule.learned && <form action={keepRuleAction}><input type="hidden" name="id" value={rule.id} /><button className="btn btn-text">Keep</button></form>}
        <button className="btn btn-text" onClick={() => setEditing(true)}>Correct</button>
        <form action={removeRuleAction}><input type="hidden" name="id" value={rule.id} /><button className="btn btn-text">Remove</button></form>
      </div>
    </li>
  );
}

const Proof = ({ url }: { label: string; url?: string }) => <a href={url} target="_blank" rel="noreferrer" className="text-mat-text underline">Open it</a>;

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

export function BuildButton({ id, started = false }: { id: string; started?: boolean }) {
  const [state, action, busy] = useActionState(buildProjectAction, {});
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <button className="btn" disabled={busy}>{busy ? "Starting" : started ? "Finish the build" : "Build it"}</button>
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

export function BoxForm({ files, most }: { files: { id: string; name: string }[]; most: number }) {
  const [state, action, busy] = useActionState(learnFromBoxAction, {});
  const [chosen, setChosen] = useState(() => new Set<string>());
  return (
    <form action={action} className="space-y-4">
      <ul className="rows">
        {files.map((f) => (
          <li key={f.id}>
            <label className="flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2 hover:bg-mat-pale sm:px-4">
              <input type="checkbox" name="file" value={f.id} checked={chosen.has(f.id)} className="size-5 accent-mat"
                onChange={(e) => setChosen((old) => { const next = new Set(old); if (e.target.checked) next.add(f.id); else next.delete(f.id); return next; })} />
              <span className="min-w-0 flex-1 truncate font-medium">{f.name}</span>
            </label>
          </li>
        ))}
      </ul>
      {chosen.size > most && <p className="text-bad">Choose up to {most}. You have {chosen.size}.</p>}
      <Problem state={state} />
      <button className="btn" disabled={busy || !chosen.size || chosen.size > most}>{busy ? "Starting" : chosen.size ? `Learn from ${chosen.size} ${chosen.size === 1 ? "document" : "documents"}` : "Choose documents"}</button>
    </form>
  );
}
