import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { startRun, stopRun } from "@/lib/agent/run";
import { createSession, endSession, register, signIn, userForToken, type User } from "@/lib/auth";
import { one, query } from "@/lib/db";
import { complete, type Provider, type Reply, type Request } from "@/lib/model/gateway";
import { addTasks, createProject, getProject, listTasks } from "@/lib/projects";
import { correctRule, findRules, listRules, removeRule, stateRule } from "@/lib/rules";
import { transcript } from "@/lib/transcript";

let ada: User, ben: User;
const person = (name: string) => register({ name, email: `${name}@example.com`, password: "a long password", code: "" });
beforeAll(async () => { ada = await person("ada"); ben = await person("ben"); });

const reply = (r: Partial<Reply>): Reply => ({ text: "", toolCalls: [], provider: "test", model: "test", usage: { input: 1, output: 1 }, cutOff: false, ...r });
const call = (name: string, args: unknown, id = name) => ({ id, name, arguments: JSON.stringify(args) });
const script = (...replies: Partial<Reply>[]) => {
  const seen: Request[] = [];
  const model = async (r: Request) => { seen.push(structuredClone({ ...r, signal: undefined, onText: undefined })); const next = reply(replies.shift()!); r.onText?.(next.text); return next; };
  return { model, seen };
};
const status = async (id: string) => one<{ status: string; error: string | null }>("SELECT status, error FROM runs WHERE id = $1", [id]);

describe("accounts", () => {
  it("signs in with the right password only, and stores no plain password", async () => {
    expect((await signIn({ email: ada.email, password: "a long password" })).id).toBe(ada.id);
    await expect(signIn({ email: ada.email, password: "wrong" })).rejects.toThrow("Email or password is wrong");
    expect((await one<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = $1", [ada.id]))!.password_hash).not.toContain("a long password");
  });
  it("refuses a second account for one email", async () => { await expect(person("ada")).rejects.toThrow("already exists"); });
  it("locks an email after repeated failures", async () => {
    await person("cleo");
    for (let i = 0; i < 8; i++) await signIn({ email: "cleo@example.com", password: "no" }).catch(() => {});
    await expect(signIn({ email: "cleo@example.com", password: "a long password" })).rejects.toThrow("Too many attempts");
  });
  it("ends a session for good, and keeps only the token's hash", async () => {
    const token = await createSession(ada.id);
    expect((await userForToken(token))?.id).toBe(ada.id);
    expect(await query("SELECT 1 FROM sessions WHERE token_hash = $1", [token])).toHaveLength(0);
    await endSession(token);
    expect(await userForToken(token)).toBeUndefined();
  });
  describe("in production", () => {
    afterEach(() => vi.unstubAllEnvs());
    it("lets anyone join, and asks for a code only when one is set", async () => {
      vi.stubEnv("NODE_ENV", "production");
      expect((await person("nia")).name).toBe("nia");
      vi.stubEnv("CAD_SIGNUP_CODE", "let-me-in");
      await expect(person("dan")).rejects.toThrow("invite code");
      expect((await register({ name: "dan", email: "dan@example.com", password: "a long password", code: "let-me-in" })).name).toBe("dan");
    });
  });
});

describe("one person's data stays theirs", () => {
  it("hides and protects rules, projects, runs and conversations", async () => {
    const rule = await stateRule(ada.id, { category: "code", statement: "Name React files in kebab-case", from: "test" });
    const project = await createProject(ada.id, "Private", "Ada only");
    await addTasks(ada.id, project.id, ["First step"]);
    const run = await startRun(ada.id, "hello", { projectId: project.id }, script({ text: "Hi" }).model);
    await run.finished;

    expect(await listRules(ben.id)).toHaveLength(0);
    expect(await findRules(ben.id, "React files", null)).toHaveLength(0);
    expect(await correctRule(ben.id, rule.id, "Changed by Ben")).toBe(false);
    expect(await removeRule(ben.id, rule.id)).toBe(false);
    expect(await getProject(ben.id, project.id)).toBeUndefined();
    expect(await listTasks(ben.id, project.id)).toHaveLength(0);
    expect(await transcript(ben.id, run.conversationId)).toHaveLength(0);
    expect(await stopRun(ben.id, run.id)).toBe(false);
    await expect(addTasks(ben.id, project.id, ["Sneaky step"])).rejects.toThrow();
    await expect(startRun(ben.id, "read it", { conversationId: run.conversationId }, script({ text: "no" }).model)).rejects.toThrow("does not exist");
    await expect(startRun(ben.id, "read it", { projectId: project.id }, script({ text: "no" }).model)).rejects.toThrow("does not exist");
    const thief = script({ toolCalls: [call("open_project", { project_id: project.id })] }, { text: "Could not" });
    await (await startRun(ben.id, "open it", {}, thief.model)).finished;
    expect(thief.seen[1]!.messages.at(-1)!.content).toBe("There is no such project.");
  });
});

describe("rules", () => {
  it("puts the rules that match the request first", async () => {
    const eve = await person("eve");
    await stateRule(eve.id, { category: "design", statement: "Use generous spacing on every screen", from: "test" });
    await stateRule(eve.id, { category: "technical", statement: "Use Postgres for every database", from: "test" });
    expect((await findRules(eve.id, "which databases should I pick?", null))[0]!.statement).toContain("Postgres");
    expect((await findRules(eve.id, "a & b | ! ( '", null)).length).toBe(2);
  });
  it("keeps a project rule out of other projects", async () => {
    const fay = await person("fay");
    const [a, b] = [await createProject(fay.id, "A", "one"), await createProject(fay.id, "B", "two")];
    await stateRule(fay.id, { category: "design", statement: "Use dark green", from: "test", projectId: a.id });
    expect(await findRules(fay.id, "green", a.id)).toHaveLength(1);
    expect(await findRules(fay.id, "green", b.id)).toHaveLength(0);
  });
  it("turns a corrected guess into the person's own statement, and keeps where it came from", async () => {
    await query("INSERT INTO rules (user_id, category, kind, statement, confidence, evidence) VALUES ($1, 'code', 'inferred', 'Uses tabs', 0.4, '[{\"label\":\"repo\"}]')", [ben.id]);
    const [guess] = await listRules(ben.id);
    await correctRule(ben.id, guess!.id, "Uses two spaces");
    const [rule] = await listRules(ben.id);
    expect(rule).toMatchObject({ kind: "stated", confidence: 1, statement: "Uses two spaces", evidence: [{ label: "repo" }, { label: "Corrected by you" }] });
  });
});

describe("the agent", () => {
  it("carries work through several tools, offering project tools only once a project is open", async () => {
    const { model, seen } = script(
      { text: "Starting.", toolCalls: [call("create_project", { name: "Tasks", goal: "A task manager" })] },
      { toolCalls: [call("add_steps", { steps: ["Write the docs", "Build the app"] })] },
      { text: "Planned." },
    );
    const run = await startRun(ada.id, "Build a task manager", {}, model);
    await run.finished;
    expect(await status(run.id)).toMatchObject({ status: "done" });
    expect(seen[0]!.tools!.map((t) => t.name)).not.toContain("add_steps");
    expect(seen[1]!.tools!.map((t) => t.name)).toContain("add_steps");
    const project = await one<{ project_id: string }>("SELECT project_id FROM conversations WHERE id = $1", [run.conversationId]);
    expect((await listTasks(ada.id, project!.project_id)).map((t) => t.title)).toEqual(["Write the docs", "Build the app"]);
    const [turn] = await transcript(ada.id, run.conversationId);
    expect(turn!.parts.map((p) => (p.type === "text" ? p.text : p.state))).toEqual(["Starting.", "ok", "ok", "Planned."]);
  });
  it("hands bad tool calls back to the model instead of failing", async () => {
    const { model, seen } = script({ toolCalls: [call("create_project", { name: "" }), call("rm_rf", {}), { id: "x", name: "list_projects", arguments: "{oops" }] }, { text: "Sorry." });
    const run = await startRun(ada.id, "go", {}, model);
    await run.finished;
    expect(seen[1]!.messages.slice(-3).map((m) => m.content.split(".")[0])).toEqual(["Wrong input", "This tool is not available now", "The arguments were not valid JSON"]);
    expect(await status(run.id)).toMatchObject({ status: "done" });
  });
  it("runs one instruction at a time in a conversation, and stops when told", async () => {
    const waits = (r: Request) => new Promise<Reply>((_, no) => r.signal!.addEventListener("abort", () => no(new Error("aborted"))));
    const run = await startRun(ada.id, "long job", {}, waits);
    await expect(startRun(ada.id, "another", { conversationId: run.conversationId }, waits)).rejects.toThrow("still working");
    expect(await stopRun(ada.id, run.id)).toBe(true);
    await run.finished;
    expect(await status(run.id)).toMatchObject({ status: "stopped" });
  });
  it("never sends a tool call that was cut off before its result", async () => {
    const first = await startRun(ada.id, "one", {}, script({ text: "ok" }).model);
    await first.finished;
    await query("INSERT INTO messages (conversation_id, run_id, role, tool_calls) VALUES ($1, $2, 'assistant', $3)", [first.conversationId, first.id, JSON.stringify([call("list_projects", {}, "lost")])]);
    const { model, seen } = script({ text: "ok" });
    await (await startRun(ada.id, "two", { conversationId: first.conversationId }, model)).finished;
    expect(JSON.stringify(seen[0]!.messages)).not.toContain("lost");
  });
  it("reports a failure without leaking its details", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const run = await startRun(ada.id, "x", {}, async () => { throw new Error("secret host 10.0.0.1"); });
    await run.finished;
    expect(await status(run.id)).toEqual({ status: "failed", error: "Something went wrong inside CAD." });
  });
});

describe("the model gateway", () => {
  const sse = (...chunks: unknown[]) => chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`).join("") + "data: [DONE]\n\n";
  const good = sse({ choices: [{ delta: { content: "Hé" } }] }, { choices: [{ delta: { tool_calls: [{ index: 0, id: "c1", function: { name: "f", arguments: '{"a"' } }] } }] },
    { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: ":1}" } }] }, finish_reason: "tool_calls" }], usage: { prompt_tokens: 7, completion_tokens: 3 } });
  async function server(...answers: [number, string][]) {
    let hits = 0;
    const s = createServer((_, res) => { const [code, body] = answers[Math.min(hits++, answers.length - 1)]!; res.writeHead(code); for (const b of Buffer.from(body)) res.write(Buffer.from([b])); res.end(); });
    await new Promise<void>((r) => s.listen(0, "127.0.0.1", r));
    const provider: Provider = { id: "p", baseUrl: `http://127.0.0.1:${(s.address() as AddressInfo).port}`, models: { chat: { model: "c", effort: undefined }, plan: { model: "p", effort: "high" }, code: { model: "k", effort: undefined } } };
    return { provider, hits: () => hits };
  }
  const ask = (list: Provider[], onText?: (t: string) => void) => complete({ job: "plan", messages: [{ role: "user", content: "hi" }], onText }, list, async () => {});
  beforeAll(() => { vi.spyOn(console, "error").mockImplementation(() => {}); });

  it("joins streamed text and tool calls, whatever the network cuts them into", async () => {
    const { provider } = await server([200, good]);
    expect(await ask([provider])).toMatchObject({ text: "Hé", toolCalls: [{ id: "c1", name: "f", arguments: '{"a":1}' }], usage: { input: 7, output: 3 }, model: "p" });
  });
  it("retries a busy provider, then falls back to the next", async () => {
    const busy = await server([429, "slow down"]), spare = await server([200, good]);
    await ask([busy.provider, spare.provider]);
    expect([busy.hits(), spare.hits()]).toEqual([3, 1]);
  });
  it("does not retry a refused request", async () => {
    const bad = await server([401, "no"]);
    await expect(ask([bad.provider])).rejects.toThrow("error 401");
    expect(bad.hits()).toBe(1);
  });
  it("does not start over once text has been shown", async () => {
    const cut = await server([200, `data: ${JSON.stringify({ choices: [{ delta: { content: "Half" } }] })}\n\n`]);
    await expect(ask([cut.provider], () => {})).rejects.toThrow("closed the connection early");
    expect(cut.hits()).toBe(1);
  });
});
