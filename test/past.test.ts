import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startRun } from "@/lib/agent/run";
import { register, type User } from "@/lib/auth";
import { query } from "@/lib/db";
import { modelFor, openSkills, pastWork, skillNames } from "@/lib/learn/past";
import type { Reply, Request } from "@/lib/model/gateway";

type Fake = { private?: boolean; files: Record<string, string>; pushed: string };
const FAKE: Record<string, Fake> = {
  "own/shop": { pushed: "2026-05-01", files: { "README.md": "A shop", "src/util.ts": "export {}", "web/scene.ts": "draw the dunes\n".repeat(3000), "web/landing.css": ".hero{}", "docs/DESIGN.md": "One drawn world.", ".env.local": "KEY=1", "lib/secrets.ts": "no" } },
  "own/brain": { pushed: "2026-01-01", files: { "BRAIN.md": "Cut before you add.", "design-knowledge/anti-slop.md": "No glow.", ".agents/skills/taste/SKILL.md": "One composition.", ".agents/skills/taste/references/type.md": "Big type.", ".agents/skills/video/SKILL.md": "Cut on the beat.", "node_modules/x/skills/evil/SKILL.md": "no", ".agents/settings.json": "{}" } },
  "own/vault": { pushed: "2026-06-01", private: true, files: { "DESIGN.md": "Private design" } },
  "own/other": { pushed: "2026-07-01", files: { "DESIGN.md": "Never chosen" } },
};
let server: Server, owner: User, guest: User;
beforeAll(async () => {
  server = createServer((req, res) => {
    const url = new URL(req.url!, "http://x"), path = decodeURIComponent(url.pathname);
    const send = (v: unknown) => res.end(typeof v === "string" ? v : JSON.stringify(v));
    const list = Object.entries(FAKE).map(([full_name, f]) => ({ full_name, default_branch: "main", private: Boolean(f.private), fork: false, archived: false, size: 1, language: "TypeScript", pushed_at: f.pushed }));
    if (path === "/user/repos" || path === "/users/own/repos") return send(list);
    const [, , a, b, what, ...rest] = path.split("/"), repo = FAKE[`${a}/${b}`];
    if (!repo) { res.statusCode = 404; return send({}); }
    if (!what) return send({ private: Boolean(repo.private) });
    if (what === "commits") return send([{ sha: "c0", commit: { message: "Draw the dunes" }, parents: [1] }]);
    if (what === "git") return send({ tree: Object.entries(repo.files).map(([p, t]) => ({ path: p, type: "blob", size: t.length })) });
    return send(repo.files[rest.join("/")]!);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  vi.stubEnv("CAD_GITHUB_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  owner = await register({ name: "o", email: "po@example.com", password: "a long password", code: "" });
  guest = await register({ name: "g", email: "pg@example.com", password: "a long password", code: "" });
  for (const u of [owner, guest]) await query("INSERT INTO learnings (user_id, repos, status) VALUES ($1, $2, 'done')", [u.id, JSON.stringify(["own/shop", "own/vault"])]);
});
afterAll(() => { server.close(); vi.unstubAllEnvs(); });

describe("the person's own work, while CAD builds", () => {
  it("shows only the projects they chose, newest first, with the telling files first", async () => {
    const { past_work } = (await pastWork(owner.id, {}, {})) as { past_work: { project: string; telling_files: { path: string }[] }[] };
    expect(past_work.map((p) => p.project)).toEqual(["own/vault", "own/shop"]);
    expect(past_work[1]!.telling_files.map((f) => f.path)).toEqual(["docs/DESIGN.md", "web/landing.css", "web/scene.ts", "README.md"]);
  });
  it("never opens a private project for anybody but the owner, even when it was chosen before", async () => {
    const { past_work } = (await pastWork(guest.id, {}, {})) as { past_work: { project: string }[] };
    expect(past_work.map((p) => p.project)).toEqual(["own/shop"]);
    await expect(pastWork(guest.id, {}, { project: "own/vault", path: "DESIGN.md" })).rejects.toThrow("no such project");
  });
  it("refuses files that may hold keys, and projects nobody chose", async () => {
    for (const path of [".env.local", "lib/secrets.ts", "../../x"]) await expect(pastWork(owner.id, {}, { project: "shop", path })).rejects.toThrow("no such file");
    await expect(pastWork(owner.id, {}, { project: "own/other" })).rejects.toThrow("no such project");
  });
  it("gives a long file in parts, and lets only a file it opened be a model", async () => {
    const run = {};
    expect(modelFor(run, "own/shop:web/scene.ts")).toBeUndefined();
    const { past_work } = (await pastWork(owner.id, run, { project: "shop", path: "web/scene.ts" })) as { past_work: { continues_at_line: number; content: string } };
    expect(past_work.continues_at_line).toBe(past_work.content.split("\n").length + 1);
    expect(modelFor(run, "shop:web/scene.ts")!.url).toBe("https://github.com/own/shop/blob/c0/web/scene.ts");
    expect(modelFor(run, "shop:web/landing.css")).toBeUndefined();
  });
  it("does not keep their code after the run", async () => {
    const steps: Partial<Reply>[] = [{ toolCalls: [{ id: "a", name: "past_work", arguments: JSON.stringify({ project: "own/shop", path: "docs/DESIGN.md" }) }] }, { text: "Done." }];
    const asked: Request[] = [];
    const run = await startRun(owner.id, "Look at my shop", {}, async (r) => { asked.push(structuredClone({ ...r, onText: undefined, signal: undefined })); return { text: "", toolCalls: [], provider: "t", model: "t", usage: { input: 1, output: 1 }, cutOff: false, ...steps.shift()! }; });
    await run.finished;
    expect(JSON.stringify(asked[1]!.messages)).toContain("One drawn world.");
    const kept = await query<{ content: string }>("SELECT content FROM messages WHERE run_id = $1 AND role = 'tool'", [run.id]);
    expect(kept.map((m) => m.content).join()).not.toContain("One drawn world.");
  });
});

describe("the person's own skills", () => {
  let reader: User;
  beforeAll(async () => {
    reader = await register({ name: "r", email: "pr@example.com", password: "a long password", code: "" });
    await query("INSERT INTO learnings (user_id, repos, status) VALUES ($1, $2, 'done')", [reader.id, JSON.stringify(["own/brain", "own/vault"])]);
  });
  it("finds the ones kept in an agent's folder, and none of a package", async () => {
    expect(await skillNames(reader.id, {})).toEqual({ guides: ["BRAIN", "anti-slop"], skills: ["taste", "video"] });
  });
  it("opens them whole, with the guides, and tells what else there is", async () => {
    const { skills, missing, more } = await openSkills(reader.id, {}, ["taste", "nothing"]);
    expect(skills.map((s) => [s.name, s.text])).toEqual([["BRAIN", "Cut before you add."], ["anti-slop", "No glow."], ["taste", "One composition."]]);
    expect([missing, more]).toEqual([["nothing"], ["taste/references/type.md"]]);
    expect((await openSkills(reader.id, {}, ["taste/references/type.md"])).skills.at(-1)!.text).toBe("Big type.");
  });
  it("puts them in the instructions, and in those of the next message too", async () => {
    const seen: string[] = [];
    const model = (...r: Partial<Reply>[]) => async (q: Request): Promise<Reply> => { seen.push(q.messages[0]!.content!); return { text: "", toolCalls: [], provider: "t", model: "t", usage: { input: 1, output: 1 }, cutOff: false, ...r.shift() }; };
    const run = await startRun(reader.id, "x", {}, model({ toolCalls: [{ id: "s1", name: "use_skills", arguments: '{"names":["taste"]}' }] }, { text: "ok" }));
    await run.finished;
    expect(seen[0]).not.toContain("One composition.");
    expect(seen[1]).toContain('<skill name="taste">\nOne composition.');
    await (await startRun(reader.id, "y", { conversationId: run.conversationId }, model({ text: "ok" }))).finished;
    expect(seen[2]).toContain("One composition.");
  });
});
