import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { register, type User } from "@/lib/auth";
import { query } from "@/lib/db";
import { boxFolder } from "@/lib/learn/box";
import { lastLearning, startBoxLearning } from "@/lib/learn/learn";
import type { Reply } from "@/lib/model/gateway";
import { listRules } from "@/lib/rules";

const guide = "# Guide\n\nEvery screen needs one clear main action.\nMore text so that the document is long enough to be read at all.\n";
const FILES: Record<string, { name: string; text: string; size?: number }> = { "11": { name: "guide.md", text: guide }, "12": { name: "photo.png", text: "x" }, "13": { name: "huge.txt", text: "x", size: 900_000 } };
const calls: string[] = [];
let server: Server, owner: User, guest: User;
const model = async (): Promise<Reply> => ({ text: JSON.stringify({ rules: [
  { category: "design", statement: "Give each screen one main action.", quotes: [{ document: 1, text: "Every screen needs one clear main action." }] },
  { category: "design", statement: "Invented.", quotes: [{ document: 1, text: "This line is nowhere in there" }] },
] }), toolCalls: [], provider: "t", model: "t", usage: { input: 1, output: 1 }, cutOff: false });

beforeAll(async () => {
  server = createServer((req, res) => {
    calls.push(`${req.method} ${req.url}`);
    const path = new URL(req.url!, "http://x").pathname, [, , kind, id, what] = path.split("/");
    const send = (v: unknown) => res.end(JSON.stringify(v)), file = FILES[id ?? ""];
    if (path === "/signed/11") return res.end(guide);
    if (kind === "folders" && id === "0") return send(what ? { entries: [{ id: "5", type: "folder", name: "Brand" }, ...Object.entries(FILES).map(([id, f]) => ({ id, type: "file", name: f.name, size: f.size ?? f.text.length }))] } : { name: "All Files", parent: null });
    if (kind === "files" && file) {
      // Box answers a download with an address elsewhere.
      if (what === "content") { res.statusCode = 302; res.setHeader("location", `/signed/${id}`); return res.end(); }
      return send({ name: file.name, size: file.size ?? file.text.length });
    }
    res.statusCode = 404; res.end("{}");
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  vi.stubEnv("CAD_BOX_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  owner = await register({ name: "o", email: "o@example.com", password: "a long password", code: "" });
  guest = await register({ name: "g", email: "g@example.com", password: "a long password", code: "" });
});
afterAll(() => { server.close(); vi.unstubAllEnvs(); });

it("lists folders and only the documents it can read", async () => {
  expect(await boxFolder("0")).toEqual({ id: "0", name: "All files", parent: undefined, folders: [{ id: "5", name: "Brand" }], files: [{ id: "11", name: "guide.md" }], others: 2 });
  await expect(boxFolder("0/../../users/me")).rejects.toThrow("not a Box folder");
});
it("never opens the owner's Box to anyone else", async () => {
  calls.length = 0;
  await expect(startBoxLearning(guest.id, ["11"], model)).rejects.toThrow("Only the owner");
  expect(calls).toEqual([]);
});
it("learns quoted rules with a link, only reads, and leaves habits from code alone", async () => {
  await query("INSERT INTO rules (user_id, category, kind, statement, confidence, evidence, signal) VALUES ($1, 'code', 'observed', 'A habit from code', 0.9, '[]', 'habit:x')", [owner.id]);
  await (await startBoxLearning(owner.id, ["11", "13", "../users/me"], model)).finished;
  const last = await lastLearning(owner.id, "box");
  expect(last).toMatchObject({ status: "done", found: 1 });
  expect(last!.notes).toHaveLength(2);
  expect(await lastLearning(owner.id)).toBeUndefined();
  const rules = await listRules(owner.id);
  expect(rules.map((r) => r.statement).sort()).toEqual(["A habit from code", "Give each screen one main action."]);
  expect(rules.find((r) => r.category === "design")).toMatchObject({ kind: "inferred", evidence: [{ label: "Written in Box, guide.md, line 3", url: "https://app.box.com/file/11" }] });
  expect(calls.every((c) => c.startsWith("GET "))).toBe(true);
  await (await startBoxLearning(owner.id, ["11"], model)).finished;
  expect(await listRules(owner.id)).toHaveLength(2);
});
