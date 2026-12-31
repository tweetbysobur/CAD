import { z } from "zod";
import { getFile, look, listCommands, listFiles, saveFile, restoreFiles } from "../building";
import { one, query } from "../db";
import { modelFor, pastWork, PastWorkError } from "../learn/past";
import type { ToolSpec } from "../model/gateway";
import { addTasks, appStarted, createProject, getProject, listProjects, listTasks, setTask } from "../projects";
import { CATEGORIES, category, findRules, stateRule, statement, type Rule } from "../rules";
import { syntaxProblem } from "../syntax";
import { inside, MAX_SECONDS, readWorkspaceFile, needsAppPaused, run, serve, WorkspaceError, whileAppPaused, workspaceReady, writeFile } from "../workspace";

export type Context = { userId: string; runId: string; conversationId: string; projectId: string | null; rules: Rule[]; signal: AbortSignal };

type Tool<S extends z.ZodType = z.ZodType> = {
  description: string;
  input: S;
  /** What the person sees while it runs. */
  label: (input: z.infer<S>) => string;
  /** `project` tools are offered only when a project is open, `workspace` tools only when CAD can also build. */
  needs?: "project" | "workspace";
  timeoutMs?: number;
  run: (input: z.infer<S>, context: Context) => Promise<unknown>;
  /** Anything the person should be able to open, and whether the work itself succeeded. */
  show?: (output: any) => { detail?: string; problem?: string };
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
      if (c.projectId && c.projectId !== project.id) throw new ToolError(STAY);
      await attach(c, project.id);
      return { opened: project.name, goal: project.goal, steps: await steps(c), files: (await listFiles(c.userId, project.id)).map((f) => f.path), last_commands: (await listCommands(c.userId, project.id, 5)).map((x) => ({ purpose: x.purpose, exit_code: x.exit_code })) };
    },
  }),
  create_project: tool({
    description: "Start a new project and open it in this conversation. Use it when the person wants something built.",
    input: z.object({ name: z.string().trim().min(1).max(80), goal: z.string().trim().min(3).max(1000) }),
    label: (i) => `Starting the project ${i.name}`,
    run: async (i, c) => {
      if (c.projectId) throw new ToolError(STAY);
      const project = await createProject(c.userId, i.name, i.goal);
      await attach(c, project.id);
      return { created: project.name };
    },
  }),
  past_work: tool({
    description: "Open this person's own earlier projects. Without a project it lists them, newest first, with the files that tell most. With a project it lists that project's files. With a project and a path it gives the file. Use it before you design or structure anything, and again whenever you wonder how they would do something.",
    timeoutMs: 60_000,
    input: z.object({ project: z.string().max(140).optional().describe("Name from the list, such as owner/name"), path: z.string().max(300).optional(), from_line: z.number().int().positive().optional() }),
    label: (i) => (!i.project ? "Looking through your past projects" : i.path ? `Reading ${i.path.split("/").pop()} in your ${i.project.split("/").pop()}` : `Opening your ${i.project.split("/").pop()}`),
    run: (i, c) => pastWork(c.userId, c, i),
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
  set_step: tool({
    description: "Record where a step of the plan stands. Mark it doing when you begin and done only after its result was checked.",
    needs: "project",
    input: z.object({ number: z.number().int().positive(), status: z.enum(["todo", "doing", "done", "failed"]), note: z.string().max(300).default("") }),
    label: (i) => `Step ${i.number}: ${{ todo: "to do", doing: "started", done: "done", failed: "failed" }[i.status]}`,
    run: async (i, c) => {
      if (!(await setTask(c.userId, c.projectId!, i.number, i.status, i.note))) throw new ToolError("There is no step with this number.");
      return { ok: true };
    },
  }),
  write_file: tool({
    description: "Create or replace one whole text file in the project. Call it once for each file. A file with a syntax error is refused. rules is required: the ids of the rules that show in this file, such as R3, at most four, or an empty list when none does. modelled_on: when you built this file from one of theirs that you opened with past_work, name it as project:path. A file you have not read is not replaced.",
    needs: "workspace",
    timeoutMs: 60_000,
    input: z.object({ path: z.string().min(1).max(200), content: z.string().max(200_000), rules: z.array(z.string()).max(60).transform((r) => r.slice(0, 8)), modelled_on: z.string().max(400).optional() }),
    label: (i) => `Writing ${i.path}`,
    run: async (i, c) => {
      const path = inside(i.path);
      if (!seen(c).has(path) && !(await getFile(c.userId, c.projectId!, path))) {
        const there = await readWorkspaceFile(c.userId, c.projectId!, path, c.signal);
        seen(c).add(path);
        if (there?.trim()) throw new ToolError(`Not saved. ${path} already exists and you have not read it. Keep what it sets up: use edit_file, or send the whole file again with those parts in it. It holds:\n${there.slice(0, 8_000)}`);
      }
      return { written: await store(c, path, i.content, i.rules, i.modelled_on) };
    },
  }),
  edit_file: tool({
    description: "Change part of a file: replaces old_text, which must stand in the file exactly once, with new_text. Better than write_file for small changes.",
    needs: "workspace",
    timeoutMs: 60_000,
    input: z.object({ path: z.string().min(1).max(200), old_text: z.string().min(1).max(50_000), new_text: z.string().max(50_000) }),
    label: (i) => `Changing ${i.path}`,
    run: async (i, c) => {
      const text = await readWorkspaceFile(c.userId, c.projectId!, i.path, c.signal);
      if (text === undefined) throw new ToolError("There is no such file.");
      const times = text.split(i.old_text).length - 1;
      if (times !== 1) throw new ToolError(times ? `old_text stands in the file ${times} times. Include more of the lines around it.` : "old_text is not in the file. Read the file and copy the text exactly.");
      return { changed: await store(c, i.path, text.replace(i.old_text, () => i.new_text), []) };
    },
  }),
  read_file: tool({
    description: "Read a file of the project as it is now.",
    needs: "workspace",
    input: z.object({ path: z.string().min(1).max(200) }),
    label: (i) => `Reading ${i.path}`,
    run: async (i, c) => {
      const content = await readWorkspaceFile(c.userId, c.projectId!, i.path, c.signal);
      seen(c).add(inside(i.path));
      if (content === undefined) throw new ToolError(`There is no such file. Files: ${(await listFiles(c.userId, c.projectId!)).map((f) => f.path).join(", ") || "none"}`);
      return { path: i.path, content: content.length > 40_000 ? `${content.slice(0, 40_000)} [cut]` : content };
    },
  }),
  run_command: tool({
    description: `Run a shell command in the project folder of the workspace, and get its real exit code and output. For installing, type checks, tests and builds. It must end by itself within ${MAX_SECONDS} seconds, so never start a server with it.`,
    needs: "workspace",
    timeoutMs: (MAX_SECONDS + 60) * 1000,
    input: z.object({ command: z.string().min(1).max(4000), purpose: z.string().min(3).max(120).describe("What this does, for the person. For example: Run the tests"), seconds: z.number().int().min(5).max(MAX_SECONDS).default(120) }),
    label: (i) => i.purpose,
    run: async (i, c) => {
      const pause = needsAppPaused(i.command) && Boolean((await getProject(c.userId, c.projectId!))?.app_url);
      const go = () => run(c.userId, c.projectId!, i.command, i.seconds, c.signal);
      const r = pause ? await whileAppPaused(c.userId, go) : await go();
      await query("INSERT INTO commands (user_id, project_id, run_id, purpose, command, exit_code, output, duration_ms) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)", [c.userId, c.projectId, c.runId, i.purpose, i.command, r.exitCode, r.output, r.durationMs]);
      return { command: i.command, exit_code: r.exitCode, output: r.output, ...(pause ? { note: "The running app was stopped during this command, because only one program can use its database and files. It is running again now." } : {}) };
    },
    show: (o) => ({ detail: `$ ${o.command}\n${o.output}`.trim(), problem: o.exit_code === 0 ? undefined : o.exit_code === null ? "It did not finish" : `Exit code ${o.exit_code}` }),
  }),
  start_app: tool({
    description: "Start the built app and keep it running. The command must serve on port 8080 and address 0.0.0.0, for example: npx next start -p 8080 -H 0.0.0.0. It then opens a page in a real browser on a phone and a wide screen, and gives you the reply and what to improve, or the server log when it fails. Call it again to restart the app. Never start, stop or kill a server with run_command.",
    needs: "workspace",
    timeoutMs: 280_000,
    input: z.object({ command: z.string().min(3).max(1000), check_path: z.string().regex(/^\/[\w\-./?=&%]*$/).default("/") }),
    label: () => "Starting the app",
    run: async (i, c) => {
      const url = await serve(c.userId, c.projectId!, i.command);
      const check = await run(c.userId, c.projectId!, `for n in $(seq 25); do code=$(curl -s -m 10 -o /tmp/page -w '%{http_code}' 'http://localhost:8080${i.check_path}'); [ "$code" != 000 ] && break; sleep 1; done; echo "HTTP $code"; head -c 1500 /tmp/page; [ "$code" -ge 200 ] && [ "$code" -lt 400 ] || { echo; echo "Server log:"; tail -n 25 "$PWD.log"; }; [ "$code" -ge 200 ] && [ "$code" -lt 400 ]`, 90, c.signal);
      if (check.exitCode !== 0) return { works: false, reply: check.output };
      await appStarted(c.userId, c.projectId!, url, i.command);
      return { works: true, reply: check.output, ...(await look(c.userId, c.projectId!, i.check_path, [], c.signal).catch((error) => {
        if (!(error instanceof WorkspaceError)) throw error;
        return { styled: true, problems: ["The app runs, but it could not be looked at in a browser. Try use_app."] };
      })) };
    },
    show: (o) => ({ detail: [seenText(o), o.reply].filter(Boolean).join("\n\n"), problem: !o.works ? "The app did not answer properly" : o.styled ? undefined : "The page has no working styles" }),
  }),
  use_app: tool({
    description: `Use the running app in a real browser like a person would, and measure the page on a phone and on a wide screen. You get what failed, and problems such as errors, overflow, weak contrast and small controls. Give steps to try the main action and check that it is still there after a reload. Remove test data in the last steps. Without steps it only looks at the page.`,
    needs: "workspace",
    timeoutMs: 170_000,
    input: z.object({
      path: z.string().regex(/^\/[\w\-./?=&%]*$/).default("/"),
      steps: z.array(z.object({
        do: z.enum(["open", "click", "fill", "see", "not see", "reload"]),
        target: z.string().max(200).optional().describe("The visible text or label of the button, link or field. For open, a path"),
        value: z.string().max(500).optional().describe("Only for fill"),
      })).max(25).default([]),
    }),
    label: (i) => (i.steps.length ? "Using the app in a browser" : "Looking at the page in a browser"),
    run: (i, c) => {
      const bad = i.steps.find((s) => s.do !== "reload" && !s.target);
      if (bad) throw new ToolError(`The step "${bad.do}" needs a target.`);
      return look(c.userId, c.projectId!, i.path, i.steps, c.signal);
    },
    show: (o) => ({ detail: seenText(o), problem: o.done.some((d: string) => d.startsWith("FAILED")) ? "A step did not work" : !o.styled ? "The page has no working styles" : undefined }),
  }),
};

/** Files the agent has looked at in this run, so it never replaces one blindly. */
const looked = new WeakMap<Context, Set<string>>();
const seen = (c: Context) => looked.get(c) ?? looked.set(c, new Set()).get(c)!;

/** The reason shown on a file that was built from one of the person's own. */
export const FROM_YOUR_WORK = "Built from your own code";

/** Saves a file in the workspace and keeps a copy with the rules behind it. */
async function store(c: Context, given: string, content: string, ids: string[], like?: string): Promise<string> {
  const path = inside(given);
  const problem = syntaxProblem(path, content);
  if (problem) throw new ToolError(`Not saved, because of a syntax error. ${problem}`);
  await writeFile(c.userId, c.projectId!, path, content, c.signal);
  const reasons = [...new Set(ids)].flatMap((id) => c.rules[Number(id.replace(/^R/i, "")) - 1] ?? []);
  const model = like ? modelFor(c, like) : undefined;
  await saveFile(c.userId, c.projectId!, path, content, [
    ...(model ? [{ statement: FROM_YOUR_WORK, evidence: [{ label: `${model.path} in ${model.repo.split("/")[1]}`, url: model.url }] }] : []),
    ...reasons.map((r) => ({ statement: r.statement, evidence: r.evidence })),
  ]);
  return path;
}

/** A conversation keeps its project, so work never lands where the person does not look for it. */
async function attach(c: Context, projectId: string) {
  await query("UPDATE conversations SET project_id = $3 WHERE id = $1 AND user_id = $2", [c.conversationId, c.userId, projectId]);
  c.projectId = projectId;
}
const seenText = (o: { problems?: string[]; done?: string[]; notes?: string[] }) =>
  o.problems && [...(o.done ?? []), o.problems.length ? `To improve:\n${o.problems.map((p) => `- ${p}`).join("\n")}` : "The browser found nothing to improve.", ...(o.notes ?? [])].join("\n");
const steps = async (c: Context) => (await listTasks(c.userId, c.projectId!)).map((t) => ({ number: t.position, title: t.title, status: t.status, note: t.note }));

const STAY = "This conversation belongs to the project that is open, so all work goes there. Build it there, even when another project looks alike. To work on another project, the person opens that project.";
const checked = new WeakMap<Context, string>();
const available = (t: Tool, c: Context) => !t.needs || (Boolean(c.projectId) && (t.needs === "project" || workspaceReady()));

export const offered = (c: Context): ToolSpec[] =>
  Object.entries(TOOLS).filter(([, t]) => available(t, c)).map(([name, t]) => ({ name, description: t.description, parameters: z.toJSONSchema(t.input, { io: "input" }) }));

export type Outcome = { ok: boolean; label: string; output: string; detail?: string; problem?: string };

/** Runs one tool. A failure becomes text the model can read and act on. */
export async function useTool(name: string, args: string, c: Context, onStart: (label: string) => Promise<void>): Promise<Outcome> {
  const t = TOOLS[name];
  if (!t || !available(t, c)) return { ok: false, label: `Unknown tool ${name}`, output: "This tool is not available now." };
  let raw: unknown;
  try { raw = JSON.parse(args || "{}"); } catch { return { ok: false, label: name, output: "The arguments were not valid JSON." }; }
  const input = t.input.safeParse(raw);
  if (!input.success) return { ok: false, label: name, output: `Wrong input. ${z.prettifyError(input.error)}` };
  const label = t.label(input.data);
  await onStart(label);
  let timer: NodeJS.Timeout | undefined;
  try {
    const limit = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new ToolError("This took too long and was given up.")), t.timeoutMs ?? 20_000); });
    const work = async () => {
      let restored = 0;
      if (t.needs === "workspace" && checked.get(c) !== c.projectId) {
        restored = await restoreFiles(c.userId, c.projectId!, c.signal);
        checked.set(c, c.projectId!);
      }
      const output = await t.run(input.data, c);
      return restored && output && typeof output === "object" ? { ...output, workspace: `The workspace was new, so CAD put ${restored} saved files back. Installed packages and app data are not there. Install again.` } : output;
    };
    const output = await Promise.race([work(), limit]);
    const shown = t.show?.(output);
    return { ok: !shown?.problem, label, output: JSON.stringify(output), ...shown };
  } catch (error) {
    const known = error instanceof ToolError || error instanceof WorkspaceError || error instanceof PastWorkError;
    if (!known && !c.signal.aborted) console.error("tool failed", name, error);
    return { ok: false, label, output: known ? error.message : "The tool failed because of an internal error." };
  } finally {
    clearTimeout(timer);
  }
}

export const conversationProject = async (userId: string, id: string) =>
  (await one<{ project_id: string | null }>("SELECT project_id FROM conversations WHERE id = $1 AND user_id = $2", [id, userId]))?.project_id ?? null;
