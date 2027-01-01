import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startRun } from "@/lib/agent/run";
import { register, type User } from "@/lib/auth";
import { getFile, getPicture, listCommands, listFiles, listPictures, look, saveFile, syncFiles } from "@/lib/building";
import { ModelError, type Reply, type Request } from "@/lib/model/gateway";
import { appStarted, createProject, getProject, listTasks, listProjects } from "@/lib/projects";
import { stateRule } from "@/lib/rules";
import { transcript } from "@/lib/transcript";
import { inside, run, spriteFor, needsAppPaused } from "@/lib/workspace";

type Call = { method: string; url: string; auth?: string; body: string };
let server: Server, calls: Call[] = [], execReply: object[], disk: Record<string, string> = {}, onCommand: Record<string, string> = {}, ada: User, ben: User;
const call = (name: string, args: unknown) => ({ id: `${name}-${Math.random()}`, name, arguments: JSON.stringify(args) });
const reply = (r: Partial<Reply>): Reply => ({ text: "", toolCalls: [], provider: "t", model: "t", usage: { input: 1, output: 1 }, cutOff: false, ...r });
const script = (...steps: (Partial<Reply> | Error)[]) => {
  const seen: Request[] = [];
  return { seen, model: async (r: Request) => { seen.push({ ...r, messages: structuredClone(r.messages) }); const next = steps.shift()!; if (next instanceof Error) { r.onText?.("half a sent"); throw next; } r.onText?.(next.text ?? ""); return reply(next); } };
};

beforeAll(async () => {
  const made = new Set<string>();
  server = createServer((req, res) => {
    let body = "";
    req.on("data", (d) => (body += d)).on("end", () => {
      const url = decodeURIComponent(req.url!);
      calls.push({ method: req.method!, url, auth: req.headers.authorization, body });
      const name = url.split("/")[2]?.split("?")[0] ?? "";
      if (req.method === "POST" && url === "/sprites") { made.add(JSON.parse(body).name); return res.end("{}"); }
      if (!made.has(name)) { res.statusCode = 404; return res.end("{}"); }
      if (url.endsWith("/exec") && body.includes("readFileSync")) return res.end(JSON.stringify({ type: "stdout", data: JSON.stringify(disk) }));
      if (url.endsWith("/exec")) disk = { ...disk, ...onCommand };
      if (url.endsWith("/exec")) return res.end(execReply.map((e) => JSON.stringify(e)).join("\n"));
      res.end(JSON.stringify({ url: `https://${name}.example` }));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  vi.stubEnv("SPRITES_API_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  vi.stubEnv("SPRITES_TOKEN", "limited-key");
  [ada, ben] = [await register({ name: "a", email: "a@example.com", password: "a long password", code: "" }), await register({ name: "b", email: "b@example.com", password: "a long password", code: "" })];
});
afterAll(() => { server.close(); vi.unstubAllEnvs(); });
beforeEach(() => { calls = []; disk = {}; onCommand = {}; execReply = [{ type: "stdout", data: "ok\n" }, { type: "exec", exit_status: 0 }]; });

describe("the workspace", () => {
  it("is one Sprite for each person, named out of reach of the connectors, with a closed network", async () => {
    await run(ada.id, "p", "true", 10);
    expect(spriteFor(ada.id)).toMatch(/^build-/);
    expect(spriteFor(ada.id)).not.toBe(spriteFor(ben.id));
    const policy = calls.find((c) => c.url.endsWith("/policy/network"))!;
    expect(JSON.parse(policy.body).rules.map((r: { domain: string }) => r.domain)).toEqual(["registry.npmjs.org", "fonts.googleapis.com", "fonts.gstatic.com"]);
    expect(calls.findIndex((c) => c === policy)).toBeLessThan(calls.findIndex((c) => c.url.endsWith("/exec")));
    expect(calls.map((c) => c.body).join()).not.toContain("limited-key");
  });
  it("refuses paths that leave the project", () => {
    for (const bad of ["../x", "/etc/passwd", "a/../../x", "", ".", "a\nb"]) expect(() => inside(bad)).toThrow("not a path");
    expect(inside("./src//app/../page.tsx")).toBe("src/page.tsx");
  });
  it("reports a failed, a cut off and a very long command as they were", async () => {
    execReply = [{ type: "stderr", data: "\u001b[31mbroken\u001b[0m\n" }, { type: "exec", exit_status: 2 }];
    expect(await run(ada.id, "p", "x", 10)).toMatchObject({ exitCode: 2, output: "broken" });
    execReply = [{ type: "stdout", data: "so far" }, { type: "error", error: { code: "exec_timeout" } }];
    expect(await run(ada.id, "p", "x", 10)).toMatchObject({ exitCode: null, output: "so far\nStopped after 10 seconds." });
    execReply = [{ type: "stdout", data: `first${"x".repeat(50_000)}last` }, { type: "exec", exit_status: 0 }];
    const { output } = await run(ada.id, "p", "x", 10);
    expect(output.startsWith("first") && output.endsWith("last") && output.length < 6100).toBe(true);
  });
});

describe("building", () => {
  it("keeps files with the rules behind them, and real command results", async () => {
    await stateRule(ada.id, { category: "code", statement: "Name React files in kebab-case", from: "test" });
    execReply = [{ type: "stdout", data: "1 failed" }, { type: "exec", exit_status: 1 }];
    const { model, seen } = script(
      { toolCalls: [call("create_project", { name: "Tasks", goal: "A task app" })] },
      { toolCalls: [call("add_steps", { steps: ["Write the app"] }), call("write_file", { path: "../../escape", content: "x", rules: [] })] },
      { toolCalls: [call("write_file", { path: "src/task-list.tsx", content: "export {}", rules: ["R1", "R99", "junk"] }), call("run_command", { command: "npm test", purpose: "Run the tests" }), call("set_step", { number: 1, status: "failed", note: "A test fails" })] },
      { text: "One test fails." },
      { toolCalls: [call("check_work", {})] },
      { text: '{"rules":[{"id":"R1","holds":"yes","where":"src/task-list.tsx"}]}' },
      { text: "One test fails. The rules hold." },
    );
    onCommand = { "src/task-list.tsx": "export {} // patched by a command" };
    const r = await startRun(ada.id, "Build a task app", {}, model);
    await r.finished;
    expect(seen[1]!.messages[0]!.content).toContain("R1 [code] Name React files in kebab-case");
    const [turn] = await transcript(ada.id, r.conversationId);
    const tools = turn!.parts.filter((p) => p.type === "tool");
    expect(tools.map((t) => t.state)).toEqual(["ok", "ok", "failed", "ok", "failed", "ok", "ok", "ok"]);
    // It called itself finished with unchecked changes, so CAD sent it back.
    expect(seen[4]!.messages.at(-1)!.content).toContain("Call check_work now");
    expect(tools[7]).toMatchObject({ label: "Checking the work against your rules", detail: "Rules it follows:\n- Name React files in kebab-case (src/task-list.tsx)" });
    expect(turn!.parts.at(-1)).toMatchObject({ text: "One test fails. The rules hold." });
    expect(tools[4]).toMatchObject({ label: "Run the tests", problem: "Exit code 1", detail: "$ npm test\n1 failed" });
    const { project_id: id } = (await (await import("@/lib/db")).one<{ project_id: string }>("SELECT project_id FROM conversations WHERE id = $1", [r.conversationId]))!;
    expect((await listFiles(ada.id, id)).map((f) => f.path)).toEqual(["src/task-list.tsx"]);
    expect((await getFile(ada.id, id, "src/task-list.tsx"))!.content).toContain("patched by a command");
    expect((await getFile(ada.id, id, "src/task-list.tsx"))!.rules).toEqual([{ statement: "Name React files in kebab-case", evidence: [{ label: "test" }] }]);
    expect((await listCommands(ada.id, id))[0]).toMatchObject({ command: "npm test", exit_code: 1, output: "1 failed" });
    expect((await listTasks(ada.id, id))[0]).toMatchObject({ status: "failed", note: "A test fails" });
    expect(await getFile(ben.id, id, "src/task-list.tsx")).toBeUndefined();
    expect(await listCommands(ben.id, id)).toEqual([]);
  });
  it("reminds CAD of a step it started and never closed", async () => {
    const project = await createProject(ada.id, "Steps", "Three steps");
    const { model, seen } = script(
      { toolCalls: [call("add_steps", { steps: ["Notes", "Setup"] }), call("set_step", { number: 1, status: "doing" }), call("set_step", { number: 2, status: "doing" })] },
      { toolCalls: [call("set_step", { number: 1, status: "done" }), call("set_step", { number: 2, status: "done" })] },
      { text: "Both are done." },
    );
    await (await startRun(ada.id, "go", { projectId: project.id }, model)).finished;
    expect(seen[1]!.messages.at(-1)!.content).toContain("Step 1 is still marked as started");
    expect(seen[2]!.messages.at(-1)!.content).not.toContain("still marked");
    expect((await listTasks(ada.id, project.id)).map((t) => t.status)).toEqual(["done", "done"]);
  });
  it("offers the app's address only after the app answered", async () => {
    const project = await createProject(ada.id, "App", "An app");
    const start = { toolCalls: [call("start_app", { command: "npx next start -p 8080" })] };
    execReply = [{ type: "stdout", data: "HTTP 500" }, { type: "exec", exit_status: 1 }];
    await (await startRun(ada.id, "start", { projectId: project.id }, script(start, { text: "It fails." }).model)).finished;
    expect((await getProject(ada.id, project.id))!.app_url).toBeNull();
    execReply = [{ type: "stdout", data: "HTTP 200" }, { type: "exec", exit_status: 0 }];
    await (await startRun(ada.id, "start", { projectId: project.id }, script({ toolCalls: [call("start_app", { command: "npx next start -p 8080" })] }, { text: "Up." }).model)).finished;
    expect((await getProject(ada.id, project.id))!.app_url).toBe(`https://${spriteFor(ada.id)}.example`);
  });
  it("refuses broken code, and changes a file only where the text is certain", async () => {
    const project = await createProject(ada.id, "Edit", "Edits");
    disk = { "a.ts": "const a = 1;\nconst b = 1;\n" };
    const { model, seen } = script({ toolCalls: [
      call("write_file", { path: "b.tsx", content: "export const x = (\n  <p>hi</p>\n);\nconst y = = 2;", rules: [] }),
      call("edit_file", { path: "a.ts", old_text: "= 1", new_text: "= 2" }),
      call("edit_file", { path: "a.ts", old_text: "a = 1", new_text: "a = (" }),
      call("edit_file", { path: "a.ts", old_text: "a = 1", new_text: "a = 2" }),
    ] }, { text: "ok" });
    await (await startRun(ada.id, "edit", { projectId: project.id }, model)).finished;
    const said = seen[1]!.messages.slice(-4).map((m) => m.content);
    expect(said[0]).toMatch(/syntax error.*line 4: const y = = 2;/);
    expect(said[1]).toContain("2 times");
    expect(said[2]).toContain("syntax error");
    expect(said[3]).toContain("a.ts");
    expect((await getFile(ada.id, project.id, "a.ts"))!.content).toBe("const a = 2;\nconst b = 1;\n");
    expect(await getFile(ada.id, project.id, "b.tsx")).toBeUndefined();
  });
  it("does not replace a file it has not read", async () => {
    const project = await createProject(ada.id, "Guard", "Keep config");
    disk = { "next.config.ts": "export default { tailwind: 1 };" };
    const write = () => call("write_file", { path: "next.config.ts", content: "export default { tailwind: 1, more: 2 };", rules: [] });
    const { model, seen } = script({ toolCalls: [write()] }, { toolCalls: [write()] }, { text: "ok" });
    await (await startRun(ada.id, "config", { projectId: project.id }, model)).finished;
    expect(seen[1]!.messages.at(-1)!.content).toMatch(/already exists.*tailwind: 1/s);
    expect(seen[2]!.messages.at(-1)!.content).toContain("written");
  });
  it("stops the app while a command may open its database or replace its files, and always starts it again", async () => {
    const project = await createProject(ada.id, "Pause", "Clean");
    const command = (text: string) => ({ toolCalls: [call("run_command", { command: text, purpose: "Do it now" })] });
    const order = () => calls.map((c) => /\/services\/app\/(stop|start)$/.exec(c.url)?.[1] ?? (c.url.includes("/exec") ? "exec" : "")).filter(Boolean).join(" ");
    const { model } = script(command("npm run build"), { text: "ok" }, { toolCalls: [call("start_app", { command: "npx next start" })] }, { text: "ok" });
    calls.length = 0;
    const first = await startRun(ada.id, "build", { projectId: project.id }, model);
    await first.finished;
    expect(order()).not.toMatch(/stop|start/);
    await (await startRun(ada.id, "start", { conversationId: first.conversationId }, model)).finished;
    execReply = [{ type: "stderr", data: "boom" }, { type: "exec", exit_status: 1 }];
    calls.length = 0;
    await (await startRun(ada.id, "clean", { conversationId: first.conversationId }, script(command("node -e \"import('@electric-sql/pglite')\""), { text: "ok" }).model)).finished;
    expect(order()).toContain("stop exec start");
    expect(order().match(/stop/g)).toHaveLength(1);
  });
  it("knows which commands may touch the app's data or files", () => {
    for (const c of ["npm run build", "node scripts/seed.mjs", "rm -rf data/db", "npx tsx src/clean.ts", "npx next dev -p 3000", "npm run migrate"]) expect(needsAppPaused(c), c).toBe(true);
    for (const c of ["npx tsc --noEmit", "npx vitest run", "curl -s localhost:8080/api/x", "grep -n label docs/DESIGN.md", "npm install zod"]) expect(needsAppPaused(c), c).toBe(false);
  });
  it("keeps a project's work in that project, even when another one looks alike", async () => {
    const [old, project] = [await createProject(ada.id, "Shop one", "A shop"), await createProject(ada.id, "Shop two", "A shop")];
    const { model, seen } = script({ toolCalls: [call("open_project", { project_id: old.id }), call("create_project", { name: "Third", goal: "A shop" }), call("write_file", { path: "a.ts", content: "export {}", rules: [] })] }, { text: "ok" });
    onCommand = { "a.ts": "export {}" };
    await (await startRun(ada.id, "Build it", { projectId: project.id }, model)).finished;
    expect(seen[1]!.messages.slice(-3, -1).every((m) => m.content.includes("belongs to the project that is open"))).toBe(true);
    expect([(await listFiles(ada.id, old.id)).length, (await listFiles(ada.id, project.id)).length]).toEqual([0, 1]);
    expect((await listProjects(ada.id)).some((p) => p.name === "Third")).toBe(false);
  });
  it("puts saved files back into a new workspace, and never drops them because it is empty", async () => {
    const project = await createProject(ada.id, "Lost", "Workspace replaced");
    await saveFile(ada.id, project.id, "a.ts", "const kept = 1;", []);
    await syncFiles(ada.id, project.id);
    expect((await getFile(ada.id, project.id, "a.ts"))!.content).toBe("const kept = 1;");
    const writes = () => calls.filter((c) => c.url.includes("/fs/write") && c.url.includes(project.id) && c.body === "const kept = 1;").length;
    const { model, seen } = script({ toolCalls: [call("run_command", { command: "ls", purpose: "Look around" }), call("run_command", { command: "ls", purpose: "Look again" })] }, { text: "ok" });
    onCommand = { "a.ts": "const kept = 1;" };
    await (await startRun(ada.id, "go on", { projectId: project.id }, model)).finished;
    expect(writes()).toBe(1);
    expect(seen[1]!.messages.at(-2)!.content).toContain("put 1 saved files back");
    expect(seen[1]!.messages.at(-1)!.content).not.toContain("saved files back");
  });
  it("keeps pictures for their owner only, and takes nothing but pictures from the workspace", async () => {
    const project = await createProject(ada.id, "Look", "Pictures");
    const seen = (phone: string) => { execReply = [{ type: "stdout", data: JSON.stringify({ problems: ["Phone: small"], done: [], notes: [], styled: true, shots: { phone } }) }, { type: "exec", exit_status: 0 }]; };
    seen("/9j/AAAA");
    expect(await look(ada.id, project.id, "/", [])).toEqual({ problems: ["Phone: small"], done: [], notes: [], styled: true });
    expect((await listPictures(ada.id, project.id)).map((p) => p.screen)).toEqual(["phone"]);
    expect((await getPicture(ada.id, project.id, "phone"))!.jpeg).toBe("/9j/AAAA");
    expect(await getPicture(ben.id, project.id, "phone")).toBeUndefined();
    seen("/9j/BBBB");
    await look(ada.id, project.id, "/admin", []);
    expect((await getPicture(ada.id, project.id, "phone"))!.jpeg).toBe("/9j/AAAA"); // The front page stays.
    seen(Buffer.from("<script>alert(1)</script>").toString("base64"));
    await expect(look(ada.id, project.id, "/", [])).rejects.toThrow("no result");
    await expect(look(ben.id, project.id, "/", [])).rejects.toThrow();
  });
  it("does not start the same project twice at once", async () => {
    const project = await createProject(ada.id, "Once", "Only once");
    const first = await startRun(ada.id, "build", { projectId: project.id }, script({ text: "ok" }).model);
    await expect(startRun(ada.id, "build", { projectId: project.id }, script({ text: "ok" }).model)).rejects.toThrow("already working");
    await first.finished;
  });
  it("carries on after a dropped connection, without the half sentence", async () => {
    const r = await startRun(ada.id, "hello", {}, script(new ModelError("dropped", true), { text: "Hello." }).model);
    await r.finished;
    const [turn] = await transcript(ada.id, r.conversationId);
    expect(turn).toMatchObject({ status: "done", parts: [{ type: "text", text: "Hello." }] });
  });
  it("always sends the instruction, however long the run gets", async () => {
    const { model, seen } = script(...Array.from({ length: 60 }, () => ({ toolCalls: [call("list_projects", {})] })), { text: "Done." });
    await (await startRun(ada.id, "The first instruction", {}, model)).finished;
    expect(seen.at(-1)!.messages[1]).toEqual({ role: "user", content: "The first instruction" });
    expect(seen.at(-1)!.messages).toHaveLength(122);
  });
});

it("links only the project whose app is running, and touches nobody else's", async () => {
  const [first, second, other] = [await createProject(ada.id, "First", "One"), await createProject(ada.id, "Second", "Two"), await createProject(ben.id, "Other", "Three")];
  await appStarted(ada.id, first.id, "https://a.example", "npm start");
  await appStarted(ben.id, other.id, "https://b.example", "npm start");
  await appStarted(ada.id, second.id, "https://a.example", "npm run go");
  expect(await getProject(ada.id, first.id)).toMatchObject({ app_url: null, start_command: "npm start" });
  expect(await getProject(ada.id, second.id)).toMatchObject({ app_url: "https://a.example", start_command: "npm run go" });
  expect(await getProject(ben.id, other.id)).toMatchObject({ app_url: "https://b.example" });
  await appStarted(ben.id, second.id, "https://bad.example", "x");
  expect(await getProject(ada.id, second.id)).toMatchObject({ app_url: "https://a.example" });
});
