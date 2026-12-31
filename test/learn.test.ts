import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { register, type User } from "@/lib/auth";
import { one } from "@/lib/db";
import { isOwner, lastLearning, reposFor, startLearning } from "@/lib/learn/learn";
import { habits, type Source } from "@/lib/learn/signals";
import { writtenRules } from "@/lib/learn/written";
import type { Reply } from "@/lib/model/gateway";
import { correctRule, keepRule, listRules, removeRule } from "@/lib/rules";

const answer = (rules: unknown): Reply => ({ text: "```json\n" + JSON.stringify({ rules }) + "\n```", toolCalls: [], provider: "t", model: "t", usage: { input: 1, output: 1 }, cutOff: false });

type Fake = { private?: boolean; files: Record<string, string>; commits?: string[] };
const long = "const a = \"x\";\n".repeat(120);
const app = (deps: Record<string, string>): string => JSON.stringify({ dependencies: deps }, null, 2);
const FAKE: Record<string, Fake> = {
  "own/one": { files: { "package.json": app({ next: "1", zod: "1" }), "a.ts": long, "ui/user-card.tsx": long, "ui/top-bar.tsx": long, "ui/side-nav.tsx": long, "AGENTS.md": "# Rules\n\nWrite tests before you say a thing works.\nNever use **em dashes** in copy or documents.\nMore text to fill the page.\n" }, commits: Array(8).fill("Add the page") },
  "own/two": { files: { "package.json": app({ next: "1" }), "b.ts": long }, commits: Array(8).fill("Fix the page") },
  "own/secret": { private: true, files: { "package.json": app({ next: "1" }) }, commits: ["x"] },
};
const methods = new Set<string>();
let server: Server, owner: User, guest: User;

beforeAll(async () => {
  server = createServer((req, res) => {
    methods.add(req.method!);
    const url = new URL(req.url!, "http://x"), path = decodeURIComponent(url.pathname);
    const send = (v: unknown) => { res.setHeader("content-type", "application/json"); res.end(typeof v === "string" ? v : JSON.stringify(v)); };
    const list = Object.entries(FAKE).map(([full_name, f]) => ({ full_name, default_branch: "main", private: Boolean(f.private), fork: false, archived: false, size: 1, language: "TypeScript", pushed_at: "2026-01-01" }));
    if (path === "/user/repos" || path === "/users/own/repos") return send(list);
    const [, , a, b, what, ...rest] = path.split("/");
    const repo = FAKE[`${a}/${b}`];
    if (!repo) { res.statusCode = 404; return send({}); }
    if (what === "commits") return send((repo.commits ?? []).slice(0, Number(url.searchParams.get("per_page"))).map((message, i) => ({ sha: `c${i}`, commit: { message }, parents: [1] })));
    if (what === "git") return send({ tree: Object.entries(repo.files).map(([p, t]) => ({ path: p, type: "blob", size: t.length })) });
    if (what === "contents") return send(repo.files[rest.join("/")]!);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  vi.stubEnv("CAD_GITHUB_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  owner = await register({ name: "o", email: "o@example.com", password: "a long password", code: "" });
  guest = await register({ name: "g", email: "g@example.com", password: "a long password", code: "" });
});
afterAll(() => { server.close(); vi.unstubAllEnvs(); });

const quoteEmDash = async () => answer([
  { category: "docs", statement: "Do not use em dashes.", quotes: [{ document: 1, text: "Never use em dashes in copy" }] },
  { category: "code", statement: "Invented rule.", quotes: [{ document: 1, text: "Always deploy on a Friday night" }] },
]);

describe("who may read what", () => {
  it("gives the connected account to the first person only", async () => {
    expect([await isOwner(owner.id), await isOwner(guest.id)]).toEqual([true, false]);
    expect((await reposFor(owner.id)).map((r) => r.fullName)).toContain("own/secret");
    await expect(reposFor(guest.id)).rejects.toThrow("Enter a GitHub username");
  });
  it("never lets a guest reach a private repository, even by naming it", async () => {
    expect((await reposFor(guest.id, "own")).map((r) => r.fullName)).toEqual(["own/one", "own/two"]);
    await expect(startLearning(guest.id, ["own/secret"], "own")).rejects.toThrow("Choose at least one");
    await expect(reposFor(guest.id, "own/../../user")).rejects.toThrow("not a GitHub username");
  });
});

describe("learning", () => {
  it("saves shared habits and quoted rules, each with a link, and drops invented quotes", async () => {
    await (await startLearning(owner.id, ["own/one", "own/two"], undefined, quoteEmDash)).finished;
    expect(await lastLearning(owner.id)).toMatchObject({ status: "done", notes: [] });
    const rules = await listRules(owner.id);
    const said = rules.map((r) => r.statement);
    expect(said).toContain("Build web apps with Next.js.");
    expect(said).toContain("Write commit messages as plain sentences, with no type prefix.");
    expect(said).not.toContain("Check input with Zod."); // One repository of two.
    expect(said).not.toContain("Name component files in kebab-case, like user-card.tsx."); // One sighting.
    expect(said).not.toContain("Invented rule.");
    expect(rules.find((r) => r.statement === "Do not use em dashes.")).toMatchObject({ kind: "inferred", evidence: [{ url: "https://github.com/own/one/blob/c0/AGENTS.md#L4" }] });
    expect(rules.find((r) => r.statement.includes("Next.js"))!.evidence[1]!.url).toBe("https://github.com/own/one/blob/c0/package.json#L3");
    expect(await listRules(guest.id)).toHaveLength(0);
    expect([...methods]).toEqual(["GET"]);
  });
  it("respects what the person kept, corrected and removed when it learns again", async () => {
    const find = async (part: string) => (await listRules(owner.id)).find((r) => r.statement.includes(part));
    await keepRule(owner.id, (await find("em dashes"))!.id);
    await correctRule(owner.id, (await find("Next.js"))!.id, "Build web apps with Astro.");
    await removeRule(owner.id, (await find("plain sentences"))!.id);
    await (await startLearning(owner.id, ["own/one", "own/two"], undefined, quoteEmDash)).finished;
    expect(await find("em dashes")).toMatchObject({ kind: "stated" });
    expect(await find("Astro")).toMatchObject({ kind: "stated" });
    expect(await find("Next.js")).toBeUndefined();
    expect(await find("plain sentences")).toBeUndefined();
  });
  it("keeps the habits when the model fails, and says what is missing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await (await startLearning(guest.id, ["own/one", "own/two"], "own", async () => { throw new Error("down"); })).finished;
    const last = await lastLearning(guest.id);
    expect(last!.status).toBe("done");
    expect(last!.notes[0]).toContain("Could not read your written documents");
    expect((await listRules(guest.id)).length).toBeGreaterThan(0);
  });
  it("runs once at a time", async () => {
    const first = await startLearning(guest.id, ["own/one"], "own", quoteEmDash);
    await expect(startLearning(guest.id, ["own/one"], "own", quoteEmDash)).rejects.toThrow("already reading");
    await first.finished;
    expect(await one("SELECT 1 FROM learnings WHERE status = 'running'")).toBeUndefined();
  });
});

describe("habits", () => {
  const source = (repo: string, files: string[], text: Record<string, string> = {}): Source => ({ repo: `me/${repo}`, sha: "s", files: files.map((path) => ({ path, size: 2000 })), skills: [], commits: [], text: new Map(Object.entries(text)) });
  it("says nothing when repositories disagree", () => {
    const kebab = ["user-card.tsx", "top-bar.tsx", "side-nav.tsx"], pascal = ["UserCard.tsx", "TopBar.tsx", "SideNav.tsx"];
    const names = (...s: Source[]) => habits(s).filter((h) => h.signal === "habit:component-files").map((h) => h.statement);
    expect(names(source("a", kebab), source("b", kebab))[0]).toContain("kebab-case");
    expect(names(source("a", kebab), source("b", kebab), source("c", pascal), source("d", pascal))).toEqual([]);
  });
  it("ignores a document with no quote behind it", async () => {
    const d = { source: { repo: "me/a", sha: "s" }, path: "AGENTS.md", text: "Keep the header plain. ".repeat(10) };
    expect((await writtenRules([d], async () => answer([{ category: "design", statement: "Be bold.", quotes: [] }]))).found).toEqual([]);
  });
});
