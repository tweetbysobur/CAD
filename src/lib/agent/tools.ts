import { z } from "zod";
import { getFile, look, view, readProject, listCommands, listFiles, saveFile, restoreFiles } from "../building";
import { one, query } from "../db";
import { modelFor, openSkills, pastWork, PastWorkError, seenPictures, skillNames, type Skill } from "../learn/past";
import { canSee, type ToolSpec } from "../model/gateway";
import { drawAgain, drawPicture, TRIES, type Drawings } from "./drawing";
import { describePage, judgePage, judgeRules, type Asker, type Model } from "./eye";
import { allow, LimitError } from "../limits";
import { addTasks, appStarted, createProject, getProject, listProjects, listTasks, setTask } from "../projects";
import { CATEGORIES, category, findRules, stateRule, statement, type Rule } from "../rules";
import { syntaxProblem } from "../syntax";
import { inside, MAX_SECONDS, readWorkspaceFile, needsAppPaused, openWorkspace, run, serve, WorkspaceError, whileAppPaused, workspaceReady, writeFile } from "../workspace";

export type Context = { userId: string; runId: string; conversationId: string; projectId: string | null; rules: Rule[]; /** Their guides and skills for this work, whole. */ skills?: Skill[]; signal: AbortSignal; model?: Model; /** Pictures the person sent, and what CAD saw in them. */ inspiration?: { jpeg: string; notes: string }[]; /** Where the check of the work stands. */ check?: { due: boolean; times: number; /** Rules that held in an earlier round. */ held?: Set<string> }; /** The pictures drawn in this run, and how often. */ drawings?: Drawings };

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
const told = (error: unknown): never => { throw error instanceof LimitError ? new ToolError(error.message) : error; };
const ROUNDS = 4, SKILL_ROOM = 90_000;
/** Faults a browser can measure. No opinion about the design outweighs them. */
const BROKEN = /Cut off at the right|focus box|Words that are lost|Not on one line|wider than the screen|did not open|no working styles|do not load|Error in the page|^[45]\d\d for /;
const asker = (c: Context): Asker => ({ userId: c.userId, runId: c.runId, signal: c.signal, model: c.model });
const changed = (c: Context) => { (c.check ??= { due: true, times: 0 }).due = c.check.times < ROUNDS; };

const SCENE = `The scene file: {"size":[2000,1200],"style":"dots"|"lines"|"paint"|"flat","colours":{"ink":"#..","paper":"#..",...your names},"camera":{"eye":[x,y,z],"look":[x,y,z],"lens":degrees wide,"shift":0},"light":[x,y,z],"outline":0 to 3,"ground":{"colour":name,"pattern":{...},"paths":[{"points":[[x,z],...],"width":2,"colour":name}]} or false,"sky":{"colour":name,"cloud":name,"clouds":0 to 1,"sun":{"at":[degrees right,degrees up],"size":degrees,"colour":name}},"hills":[{"colour":name,"height":degrees}],"cutout":true for a thing alone on a clear background (with "ground":false),"things":[...]}. Units are metres, y is up, x to the right, z towards the viewer. The ground is y=0. A thing stands with the middle of its base on "at":[x,y,z] and has "colour", and can have "turn", "tilt" (forward) and "lean" in degrees, "repeat":{"count":n,"step":[x,y,z]}, "glow":true for lit windows and lamps, "pattern":{"type":"bricks"|"tiles"|"planks"|"stripes"|"checks","size":metres,"colour":name} (stripes round a cylinder: add "twist":0.8,"count":1). Shapes: box, wedge, pyramid and roof (its gable faces z) with "size":[w,h,d]. cylinder and cone with r, h, top. ball with r or size. arch with size, for doors, windows and tunnels. disc and ring with r. poly with "points":[[x,y],...] and depth, for any flat outline. turned with "profile":[[radius,height],...], for bottles, lamps, cups, vases. tube with "points":[[x,y,z],...], r, end, for handles, cables, branches. tree with "kind":"round"|"tall"|"pine"|"palm", h, trunk. person with h, "pose":"stand"|"sit"|"reach", colour (coat), legs, skin, hair. A group is {"at","turn","scale","parts":[...]} and its parts are placed from the group's own base.
Ready things, already drawn well and in true size in metres. Use them before you build anything from boxes: shop [7,4.6,5] (window, door, striped awning, sign), house [5,6,5] (windows, door, roof; "lit":true for evening), barberchair (1.5 high), barberpole (2.7), bench (1.7 wide), lamp (3.8), plant, table [1.4,0.76,0.8], counter [2.6,1.05,0.8], stall (2.8 wide), boat (5 long), sign, bike, shelf [1.6,1.9]. The ones with [w,h,d] take "size". All take "at", "turn", "scale" and these colours: "colour", "trim", "dark", "glass", "wood", "accent", and house "roof", shop "stripe", "line" and "wall":"bricks"|"planks"|"plain".
A scene that works, for a barber. Start from its numbers for the camera, light and distances, and change the things, the colours and the places to fit the product:
{"size":[2000,1200],"style":"dots","light":[-0.6,0.62,0.62],"colours":{"ink":"#1d1512","paper":"#fff6e8","red":"#c5361f","deep":"#8f2415","teal":"#1f5f68","sky":"#f4c79b","wood":"#a45f30","leaf":"#3f7550","road":"#e3bf93","glass":"#27474c","lamp":"#ffd98a","rose":"#dd8a5f"},"camera":{"eye":[1.4,2.4,22.5],"look":[1.4,4.5,0],"lens":42},"outline":1.6,"ground":{"colour":"road","pattern":{"type":"tiles","size":0.9,"colour":"wood"}},"sky":{"colour":"sky","clouds":0.5},"hills":[{"colour":"teal","height":7}],"things":[{"shape":"shop","size":[7.4,4.4,5],"at":[-4.6,0,-1],"turn":10,"colour":"red","line":"deep","glass":"glass","accent":"teal","stripe":"red"},{"shape":"barberpole","at":[-0.55,0,2.35],"colour":"red"},{"shape":"barberchair","at":[1.6,0,4.2],"turn":-32,"scale":1.5,"colour":"red"},{"shape":"person","pose":"reach","h":1.78,"at":[3.0,0,3.5],"turn":-55,"colour":"paper","legs":"teal","skin":"wood"},{"shape":"house","size":[4.8,5.6,4],"at":[5.6,0,-9],"colour":"rose","roof":"deep","glass":"glass"},{"shape":"house","size":[5,8.4,4],"at":[11.4,0,-8.5],"colour":"paper","roof":"teal","glass":"glass","trim":"sky"},{"shape":"house","size":[4.8,5.6,4],"at":[16,0,-8],"colour":"rose","roof":"deep","glass":"glass"},{"shape":"house","size":[5,7,4],"at":[-12.4,0,-4.5],"colour":"paper","roof":"teal","glass":"glass","trim":"sky"},{"shape":"bench","at":[5.6,0,1.6],"turn":-14,"wood":"wood","colour":"wood"},{"shape":"person","pose":"sit","h":1.72,"at":[5.35,0.13,1.65],"turn":-14,"colour":"teal","legs":"ink","skin":"wood"},{"shape":"lamp","at":[7.6,0,2.2],"colour":"lamp"},{"shape":"plant","at":[-8.05,0,2.7],"scale":1.5,"colour":"leaf"},{"shape":"plant","at":[-3.0,0,2.05],"scale":1.2,"colour":"leaf"},{"shape":"tree","kind":"round","h":5.4,"at":[10.6,0,0],"colour":"leaf","trunk":"wood"},{"shape":"tree","kind":"tall","h":6.5,"at":[-14.3,0,-1],"colour":"leaf"},{"shape":"bike","at":[-6.3,0,3.4],"turn":6,"colour":"teal"},{"shape":"tree","kind":"round","h":6,"at":[-15.5,0,1],"colour":"leaf","trunk":"wood"}]}
The same scene for a phone: "size":[1000,1700],"camera":{"eye":[1.2,2.1,16.5],"look":[1.0,4.7,0],"lens":46}. The same things at the same places.
How to get a good one: 12 to 20 things. The one object that says what the product is stands near the camera, whole, at 1.3 to 1.6 times its size, with a person using it or next to it. One large building or thing is cut by the left edge. Two or three houses stand far behind on the right, a hill between them, and sky fills the top half for the headline. Nothing important below y 0 at z above 5, and nothing important at the right where the white sheet stands. What has no ready thing, such as a till, a parcel or a cake, build from 5 to 15 parts in true proportions, as large as the chair here. 7 to 12 colours from one family: a strong one, a deep one of the same kind, an opposite one for roofs and glass, a pale sky, a warm ground. Choose them for this product, never the barber's. A room works the same way: a wall is a wide box behind, with shelf, counter, table and lamp in front.`;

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
    timeoutMs: 120_000,
    label: (i) => `Starting the project ${i.name}`,
    run: async (i, c) => {
      if (c.projectId) throw new ToolError(STAY);
      // Asked before any work, so nobody waits for a build that has nowhere to run.
      await allow("projects", c.userId).catch(told);
      if (workspaceReady()) await openWorkspace(c.userId).catch(told);
      const project = await createProject(c.userId, i.name, i.goal).catch(told);
      await attach(c, project.id);
      return { created: project.name };
    },
  }),
  past_work: tool({
    description: "Open this person's own earlier projects. Without a project it lists them, newest first, with the files that tell most. With a project it lists that project's files. With a project and a path it gives the file, or for a picture what it looks like. Use it before you design or structure anything, and again whenever you wonder how they would do something.",
    timeoutMs: 120_000,
    input: z.object({ project: z.string().max(140).optional().describe("Name from the list, such as owner/name"), path: z.string().max(300).optional(), from_line: z.number().int().positive().optional() }),
    label: (i) => (!i.project ? "Looking through your past projects" : i.path ? `${/\.(png|jpe?g|webp)$/i.test(i.path) ? "Looking at" : "Reading"} ${i.path.split("/").pop()} in your ${i.project.split("/").pop()}` : `Opening your ${i.project.split("/").pop()}`),
    run: (i, c) => pastWork(c.userId, c, i, canSee() ? (jpeg, name) => describePage(asker(c), jpeg, name) : undefined),
  }),
  use_skills: tool({
    description: "Open this person's own skills: the written methods they want their agents to work by. Call it without names for the list, then with the 3 to 6 that fit this work. For anything with a screen that is their skills for taste, page design, layout, type, colour, surfaces and copy, not one for video or another platform. Their general guides come along by themselves. What you open stands whole in your instructions from then on. A longer skill has more files, which you open by name, such as taste/references/type.md.",
    timeoutMs: 120_000,
    input: z.object({ names: z.array(z.string().max(200)).max(8).default([]) }),
    label: (i) => (i.names.length ? `Opening your skills: ${i.names.map((n) => n.split("/").slice(-1)[0]).join(", ")}` : "Looking through your skills"),
    run: async (i, c) => {
      try {
        if (!i.names.length) return await skillNames(c.userId, c);
        const { skills, missing, more } = await openSkills(c.userId, c, i.names);
        const all = new Map([...(c.skills ?? []), ...skills].map((s) => [`${s.repo}:${s.name}`, s]));
        let room = SKILL_ROOM;
        c.skills = [...all.values()].filter((s) => (room -= s.text.length) >= 0);
        return { in_your_instructions: c.skills.map((s) => s.name), ...(missing.length ? { not_found: missing } : {}), ...(c.skills.length < all.size ? { no_room_for: [...all.values()].filter((s) => !c.skills!.includes(s)).map((s) => s.name) } : {}), ...(more.length ? { more_files: more } : {}), next: "Work by them from now on. In docs/DESIGN.md say what each one decides here." };
      } catch (error) { throw error instanceof PastWorkError ? error : new ToolError("Your skills could not be read from GitHub this time. Try once more."); }
    },
    show: (o) => (o.in_your_instructions ? { detail: `Working by:\n${o.in_your_instructions.map((n: string) => `- ${n}`).join("\n")}` } : {}),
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
      const open = (await listTasks(c.userId, c.projectId!)).filter((t) => t.status === "doing" && t.position !== i.number).map((t) => t.position);
      return open.length ? { ok: true, still_open: `Step ${open.join(", ")} is still marked as started. If its result was checked, mark it done now.` } : { ok: true };
    },
  }),
  write_file: tool({
    description: "Create or replace one whole text file in the project. Call it once for each file. A file with a syntax error is refused. rules: the ids of the rules that show in this file, such as R3, at most four. modelled_on: when you built this file from one of theirs that you opened with past_work, name it as project:path. A file you have not read is not replaced.",
    needs: "workspace",
    timeoutMs: 60_000,
    input: z.object({ path: z.string().min(1).max(200), content: z.string().max(200_000), rules: z.array(z.string()).max(60).default([]).transform((r) => r.slice(0, 8)), modelled_on: z.string().max(400).optional() }),
    label: (i) => `Writing ${i.path}`,
    run: async (i, c) => {
      const path = inside(i.path);
      if (!c.skills) {
        const has = await skillNames(c.userId, c).catch(() => undefined);
        if (has && has.guides.length + has.skills.length) throw new ToolError(`Not saved yet. This person has written down how they work. Call use_skills first with the skills that fit this work. Their skills: ${has.skills.join(", ") || "only guides, which come along by themselves"}.`);
      }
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
  draw_scene: tool({
    description: `Draws a picture from a scene file you wrote, such as art/street.json, and saves it as public/name.webp. Solid shapes get real light, shadow, texture and ink lines, printed in a few colours, so it looks made by an illustrator. Someone then looks at it, gives a score and says what to change. Each picture gets ${TRIES} tries. A picture that is good, or has used its tries, is settled and saved in full size by itself. Use it when the app already runs. ${SCENE}`,
    needs: "workspace",
    timeoutMs: 280_000,
    input: z.object({ scene: z.string().regex(/\.json$/).max(200), save_as: z.string().regex(/^public\/[\w\-/]+\.webp$/), shows: z.string().min(10).max(500).describe("What a stranger must recognise, and where the page puts text over it"), draft: z.boolean().default(true), no_app: z.boolean().default(false).describe("True only when nothing in this project is an app that runs") }),
    label: (i) => `Drawing ${i.save_as.split("/").pop()}`,
    run: async (i, c) => {
      if (!i.no_app && !(await getProject(c.userId, c.projectId!))?.app_url) throw new ToolError("Get the app running first. Leave a plain area in one colour where the picture goes, start the app, use it, and draw then.");
      const done = await drawPicture({ ...asker(c), projectId: c.projectId!, drawings: (c.drawings ??= new Map()) }, i);
      if ("failed" in done) throw new ToolError(`Not drawn. ${done.failed}`);
      if ("drawn" in done) changed(c);
      return done;
    },
    show: (o) => ({ detail: o.seen }),
  }),
  check_work: tool({
    description: "Checks the finished work: every rule of the person against the real files, and the running page against what they sent and their own earlier work, by someone who can see it. You must pass this before you finish. Fix everything in must_fix, then call it again.",
    needs: "workspace",
    timeoutMs: 280_000,
    input: z.object({ page: z.string().regex(/^\/[\w\-./?=&%]*$/).default("/").describe("The page that matters most") }),
    label: () => "Checking the work against your rules",
    run: async (i, c) => {
      const project = (await getProject(c.userId, c.projectId!))!, state = (c.check ??= { due: true, times: 0 });
      if (state.times >= ROUNDS) { state.due = false; return { settled: true, kept: [], must_fix: [], note: `The work was checked ${ROUNDS} times, which is the most. Make sure the app still builds and runs, then give your report and name what is left.` }; }
      const checks = (await listCommands(c.userId, c.projectId!, 8)).map((x) => `${x.purpose}: exit code ${x.exit_code}`).join("\n");
      const quiet = async <T,>(work: Promise<T>) => work.catch((error) => { if (c.signal.aborted) throw error; console.error("a check gave no answer", error); return undefined; });
      const [rules, seen] = await Promise.all([
        quiet(readProject(c.userId, c.projectId!, c.signal).then((files) => judgeRules(asker(c), c.rules, files, { goal: project.goal, checks }))),
        project.app_url && canSee() ? quiet(view(c.userId, c.projectId!, i.page, [], c.signal).then(async (v) => ({ hard: v.problems.filter((p) => BROKEN.test(p)), opinion: await quiet(judgePage(asker(c), v.shots, { inspiration: (c.inspiration ?? []).map((p) => p.jpeg), theirs: seenPictures(c) }, { goal: project.goal, rules: c.rules.filter((r) => r.category === "design"), skills: c.skills })) }))) : undefined,
      ]);
      const page = seen?.opinion, hard = seen?.hard ?? [];
      // A rule that held before and now fails is the judge changing its mind more often than new damage, so it is only advice.
      const held = (state.held ??= new Set()), failing = rules?.filter((r) => r.holds === "no") ?? [], broken = failing.filter((r) => !held.has(r.rule.id));
      const wavering = failing.filter((r) => held.has(r.rule.id)).map((r) => `${r.rule.statement} ${r.fix}`);
      rules?.forEach((r) => r.holds === "yes" && held.add(r.rule.id));
      const times = ++state.times, good = !page || page.score >= 8;
      const must = [...hard.map((p) => `The page is broken. ${p}`), ...broken.map((r) => `Rule "${r.rule.statement}" is broken${r.where ? ` in ${r.where}` : ""}. ${r.fix}`), ...(good ? [] : page!.must_fix)];
      // What is left after the last round goes into the report, in the open.
      const passed = !must.length && Boolean(rules || seen), last = times >= ROUNDS;
      state.due = !(passed || last);
      if (!good && !last) drawAgain(c.drawings);
      return { passed, design_score: page?.score, kept: rules?.filter((r) => r.holds === "yes").map((r) => ({ rule: r.rule.statement, where: r.where })), must_fix: must, ...((good && page?.must_fix.length) || wavering.length ? { could_be_better: [...(good ? page?.must_fix ?? [] : []), ...wavering] } : {}),
        ...(rules ? {} : { note: "The rules could not be checked this time. Call it again." }), ...(last && !passed ? { last_round: "Fix what you can now, check that the app still works, and name in the report what is left." } : {}) };
    },
    show: (o) => ({ detail: [o.design_score !== undefined && `Design: ${o.design_score} of 10`, o.kept?.length && `Rules it follows:\n${o.kept.map((r: { rule: string; where: string }) => `- ${r.rule}${r.where ? ` (${r.where})` : ""}`).join("\n")}`, o.note, o.must_fix.length && `To fix:\n${o.must_fix.map((m: string) => `- ${m}`).join("\n")}`].filter(Boolean).join("\n\n") }),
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
  changed(c);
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
