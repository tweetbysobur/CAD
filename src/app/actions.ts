"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { AuthError, credentials, register, registration, signIn } from "@/lib/auth";
import { RunError, startRun } from "@/lib/agent/run";
import { appStarted, getProject, lastConversation } from "@/lib/projects";
import { GitHubError } from "@/lib/learn/github";
import { BoxError } from "@/lib/learn/box";
import { startBoxLearning, startLearning } from "@/lib/learn/learn";
import { category, correctRule, keepRule, removeRule, statement, stateRule } from "@/lib/rules";
import { share, unshare } from "@/lib/sharing";
import { one } from "@/lib/db";
import { run, serve, WorkspaceError } from "@/lib/workspace";
import { requireUser, startSession, stopSession } from "@/lib/session";

export type FormState = { problem?: string; values?: Record<string, string> };
const text = (form: FormData) => Object.fromEntries([...form].filter((e): e is [string, string] => typeof e[1] === "string" && !e[0].startsWith("$")));
const problemOf = (error: z.ZodError) => error.issues[0]!.message;

async function enter(form: FormData, make: (values: Record<string, string>) => Promise<{ id: string }>): Promise<FormState> {
  const values = text(form);
  try {
    await startSession((await make(values)).id);
  } catch (error) {
    if (!(error instanceof AuthError || error instanceof z.ZodError)) throw error;
    return { problem: error instanceof AuthError ? error.message : problemOf(error), values: { name: values.name ?? "", email: values.email ?? "" } };
  }
  redirect("/overview");
}
export const registerAction = async (_: FormState, form: FormData) => enter(form, async (v) => register(registration.parse(v)));
export const signInAction = async (_: FormState, form: FormData) => enter(form, async (v) => signIn(credentials.parse(v)));

export async function signOutAction() {
  await stopSession();
  redirect("/");
}

export async function themeAction(form: FormData) {
  const theme = form.get("theme");
  if (theme === "light" || theme === "dark") (await cookies()).set("cad_theme", theme, { maxAge: 31_536_000, sameSite: "lax", path: "/" });
}

export async function addRuleAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const input = z.object({ category, statement }).safeParse(text(form));
  if (!input.success) return { problem: problemOf(input.error), values: text(form) };
  await stateRule(user.id, { ...input.data, from: "You wrote this in your profile" });
  revalidatePath("/profile");
  return {};
}

export async function correctRuleAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const input = z.object({ id: z.uuid(), statement }).safeParse(text(form));
  if (!input.success) return { problem: problemOf(input.error) };
  if (!(await correctRule(user.id, input.data.id, input.data.statement))) return { problem: "This rule no longer exists." };
  revalidatePath("/profile");
  return {};
}

export async function removeRuleAction(form: FormData) {
  const user = await requireUser();
  await removeRule(user.id, z.uuid().parse(form.get("id")));
  revalidatePath("/profile");
}

export async function keepRuleAction(form: FormData) {
  const user = await requireUser();
  await keepRule(user.id, z.uuid().parse(form.get("id")));
  revalidatePath("/profile");
}

export async function learnAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  try {
    await startLearning(user.id, form.getAll("repo").map(String), String(form.get("username") ?? "") || undefined);
  } catch (error) {
    if (error instanceof GitHubError) return { problem: error.message };
    throw error;
  }
  redirect("/profile/github");
}

export async function learnFromBoxAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  try {
    await startBoxLearning(user.id, form.getAll("file").map(String));
  } catch (error) {
    if (error instanceof BoxError) return { problem: error.message };
    throw error;
  }
  redirect("/profile/box");
}

async function build(userId: string, projectId: string): Promise<never> {
  // A build that was cut short goes on in its own conversation, where CAD knows what it did.
  const last = await lastConversation(userId, projectId);
  const { conversationId } = last
    ? await startRun(userId, "Go on with this project from where you stopped, and finish the steps that are left.", { conversationId: last })
    : await startRun(userId, "Build this project according to my standards.", { projectId });
  redirect(`/workspace/${conversationId}`);
}

export async function buildProjectAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { problem: "This project does not exist." };
  try {
    return await build(user.id, id.data);
  } catch (error) {
    if (error instanceof RunError) return { problem: error.message };
    throw error;
  }
}

/** Starts a finished app again, in place of the one that runs now. */
export async function runAppAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = z.uuid().safeParse(form.get("id"));
  const project = id.success ? await getProject(user.id, id.data) : undefined;
  if (!project?.start_command) return { problem: "CAD has not built this app yet." };
  if (await one("SELECT 1 FROM runs WHERE user_id = $1 AND status = 'running' LIMIT 1", [user.id])) return { problem: "CAD is building something. Run this app when it is done." };
  try {
    const url = await serve(user.id, project.id, project.start_command);
    const check = await run(user.id, project.id, "for n in $(seq 25); do code=$(curl -s -m 10 -o /dev/null -w '%{http_code}' http://localhost:8080/); [ \"$code\" != 000 ] && exit 0; sleep 1; done; exit 1", 60);
    if (check.exitCode !== 0) return { problem: "The app did not start. Ask CAD to look at it." };
    await appStarted(user.id, project.id, url, project.start_command);
  } catch (error) {
    if (error instanceof WorkspaceError) return { problem: error.message };
    throw error;
  }
  revalidatePath(`/projects/${project.id}`);
  return {};
}

export async function shareAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { problem: "This project does not exist." };
  if (form.get("then") === "stop") await unshare(user.id, id.data);
  else if (!(await share(user.id, id.data))) return { problem: "There is nothing to show yet. Build the project first." };
  revalidatePath(`/projects/${id.data}`);
  return {};
}
