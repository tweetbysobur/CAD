"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { addRuleAction, correctRuleAction, createProjectAction, registerAction, removeRuleAction, signInAction, type FormState } from "@/app/actions";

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
      {needsCode && <Field label="Invite code" name="code" autoComplete="off" required />}
      <Problem state={state} />
      <button className="btn w-full" disabled={busy}>{busy ? "Creating your account" : "Create account"}</button>
      <p className="text-soft">Have an account? <Link href="/sign-in" className="text-mat-text underline">Sign in</Link></p>
    </form>
  );
}

export function AddRuleForm({ categories }: { categories: [string, string][] }) {
  const [state, action, busy] = useActionState(addRuleAction, {});
  return (
    <form action={action} className="card grid gap-4 p-5 sm:grid-cols-[180px_1fr_auto] sm:items-end">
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

export function RuleRow({ rule }: { rule: { id: string; statement: string; source: string; standing: string } }) {
  const [editing, setEditing] = useState(false);
  const [state, action, busy] = useActionState(async (previous: FormState, form: FormData) => {
    const next = await correctRuleAction(previous, form);
    if (!next.problem) setEditing(false);
    return next;
  }, {});
  if (editing) {
    return (
      <li className="p-4 sm:px-5">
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
    <li className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 p-4 sm:px-5">
      <div className="min-w-0 flex-1 basis-64">
        <p className="wrap-anywhere">{rule.statement}</p>
        <p className="text-sm text-soft">{rule.standing}. {rule.source}</p>
      </div>
      <div className="flex">
        <button className="btn btn-text" onClick={() => setEditing(true)}>Correct</button>
        <form action={removeRuleAction}><input type="hidden" name="id" value={rule.id} /><button className="btn btn-text">Remove</button></form>
      </div>
    </li>
  );
}

export function ProjectForm() {
  const [state, action, busy] = useActionState(createProjectAction, {});
  return (
    <form action={action} className="card space-y-4 p-5">
      <Field label="Project name" name="name" required maxLength={80} defaultValue={state.values?.name} />
      <label className="block space-y-1.5">
        <span className="font-medium">What do you want to build?</span>
        <textarea name="goal" className="field min-h-24" required minLength={3} maxLength={1000} defaultValue={state.values?.goal} />
      </label>
      <Problem state={state} />
      <button className="btn" disabled={busy}>Create project</button>
    </form>
  );
}
