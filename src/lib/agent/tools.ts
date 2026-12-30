import { z } from "zod";
import { one, query } from "../db";
import type { ToolSpec } from "../model/gateway";
import { addTasks, createProject, getProject, listProjects, listTasks } from "../projects";
import { CATEGORIES, category, findRules, stateRule, statement } from "../rules";

export type Context = { userId: string; runId: string; conversationId: string; projectId: string | null };

type Tool<S extends z.ZodType = z.ZodType> = {
  description: string;
  input: S;
  /** What the person sees while it runs. */
  label: (input: z.infer<S>) => string;
  /** `project` tools are offered only when a project is open. */
  needs?: "project";
  timeoutMs?: number;
  run: (input: z.infer<S>, context: Context) => Promise<unknown>;
};
const tool = <S extends z.ZodType>(t: Tool<S>) => t as unknown as Tool;

export class ToolError extends Error {}

export const TOOLS: Record<string, Tool> = {
  search_rules: tool({
    description: "Search the rules CAD knows about how this person works. Use it when the rules already in your instructions do not cover a choice.",
    input: z.object({ about: z.string().min(2).max(200) }),
    label: (i) => `Checking your rules about ${i.about}`,
    run: async (i, c) => (await findRules(c.userId, i.about, c.projectId)).map((r) => ({ category: r.category, rule: r.statement, kind: r.kind, confidence: r.confidence, from: r.evidence })),
  }),
  save_rule: tool({
    description: `Save a rule the person has just stated about how they like to work. Only for what they said themselves, never for a guess. Set only_this_project when they limited it to the open project. Categories: ${Object.entries(CATEGORIES).map(([k, v]) => `${k} (${v})`).join(", ")}.`,
    input: z.object({ category, statement, only_this_project: z.boolean().default(false) }),
    label: (i) => `Saving a rule: ${i.statement}`,
    run: async (i, c) => {
      if (i.only_this_project && !c.projectId) throw new ToolError("No project is open.");
      const rule = await stateRule(c.userId, { category: i.category, statement: i.statement, from: "You said this in the workspace", projectId: i.only_this_project ? c.projectId! : undefined });
      return { saved: rule.statement };
    },
  }),
  list_projects: tool({
    description: "List this person's projects and how far each one is.",
    input: z.object({}),
    label: () => "Looking at your projects",
    run: async (_, c) => (await listProjects(c.userId)).map((p) => ({ id: p.id, name: p.name, goal: p.goal, steps_done: p.done, steps: p.total })),
  }),
  open_project: tool({
    description: "Open an existing project in this conversation, to continue work on it. Take the id from list_projects.",
    input: z.object({ project_id: z.uuid() }),
    label: () => "Opening the project",
    run: async (i, c) => {
      const project = await getProject(c.userId, i.project_id);
      if (!project) throw new ToolError("There is no such project.");
      await attach(c, project.id);
      return { opened: project.name, goal: project.goal, steps: await steps(c) };
    },
  }),
  create_project: tool({
    description: "Start a new project and open it in this conversation. Use it when the person wants something built.",
    input: z.object({ name: z.string().trim().min(1).max(80), goal: z.string().trim().min(3).max(1000) }),
    label: (i) => `Starting the project ${i.name}`,
    run: async (i, c) => {
      const project = await createProject(c.userId, i.name, i.goal);
      await attach(c, project.id);
      return { created: project.name };
    },
  }),
  add_steps: tool({
    description: "Add steps to the plan of the open project, in the order they should be done.",
    needs: "project",
    input: z.object({ steps: z.array(z.string().trim().min(3).max(200)).min(1).max(20) }),
    label: (i) => `Adding ${i.steps.length} ${i.steps.length === 1 ? "step" : "steps"} to the plan`,
    run: async (i, c) => {
      await addTasks(c.userId, c.projectId!, i.steps);
      return { steps: await steps(c) };
    },
  }),
  list_steps: tool({
    description: "Read the plan of the open project.",
    needs: "project",
    input: z.object({}),
    label: () => "Reading the plan",
    run: async (_, c) => ({ steps: await steps(c) }),
  }),
};

async function attach(c: Context, projectId: string) {
  await query("UPDATE conversations SET project_id = $3 WHERE id = $1 AND user_id = $2", [c.conversationId, c.userId, projectId]);
  c.projectId = projectId;
}
const steps = async (c: Context) => (await listTasks(c.userId, c.projectId!)).map((t) => ({ number: t.position, title: t.title, status: t.status, note: t.note }));

export const offered = (c: Context): ToolSpec[] =>
  Object.entries(TOOLS).filter(([, t]) => t.needs !== "project" || c.projectId).map(([name, t]) => ({ name, description: t.description, parameters: z.toJSONSchema(t.input, { io: "input" }) }));

export type Outcome = { ok: boolean; label: string; output: string };

/** Runs one tool. A failure becomes text the model can read and act on. */
export async function useTool(name: string, args: string, c: Context, onStart: (label: string) => Promise<void>): Promise<Outcome> {
  const t = TOOLS[name];
  if (!t || (t.needs === "project" && !c.projectId)) return { ok: false, label: `Unknown tool ${name}`, output: "This tool is not available now." };
  let raw: unknown;
  try { raw = JSON.parse(args || "{}"); } catch { return { ok: false, label: name, output: "The arguments were not valid JSON." }; }
  const input = t.input.safeParse(raw);
  if (!input.success) return { ok: false, label: name, output: `Wrong input. ${z.prettifyError(input.error)}` };
  const label = t.label(input.data);
  await onStart(label);
  let timer: NodeJS.Timeout | undefined;
  try {
    const limit = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new ToolError("This took too long and was given up.")), t.timeoutMs ?? 20_000); });
    return { ok: true, label, output: JSON.stringify(await Promise.race([t.run(input.data, c), limit])) };
  } catch (error) {
    if (!(error instanceof ToolError)) console.error("tool failed", name, error);
    return { ok: false, label, output: error instanceof ToolError ? error.message : "The tool failed because of an internal error." };
  } finally {
    clearTimeout(timer);
  }
}

export const conversationProject = async (userId: string, id: string) =>
  (await one<{ project_id: string | null }>("SELECT project_id FROM conversations WHERE id = $1 AND user_id = $2", [id, userId]))?.project_id ?? null;
