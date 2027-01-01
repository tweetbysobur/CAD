import { mkdtemp, readFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { enterWithGitHub, githubLogin, register, signIn, type User } from "@/lib/auth";
import { one } from "@/lib/db";
import { askGitHub, githubSignIn, keepApp, manifest, whoIs } from "@/lib/github-sign-in";

let owner: User, file: string;
const ada = { id: 11, login: "ada", name: "Ada" };
const answers = (...replies: unknown[]) => { const sent = vi.fn(async (..._: [string, RequestInit]) => Response.json(replies.shift())); vi.stubGlobal("fetch", sent); return sent; };
beforeAll(async () => {
  file = path.join(await mkdtemp(path.join(tmpdir(), "cad-")), "github-app.json");
  process.env.CAD_GITHUB_APP_FILE = file;
  owner = await register({ name: "Owner", email: "owner@example.com", password: "a long password", code: "" });
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("turning GitHub sign-in on", () => {
  it("is off until the owner made the app, and asks GitHub for no permissions", async () => {
    expect(await githubSignIn()).toBe(false);
    await expect(askGitHub("s", "v")).rejects.toThrow("not on yet");
    expect(JSON.parse(manifest("https://cad.test"))).toMatchObject({ default_permissions: {}, callback_urls: ["https://cad.test/api/github/back"] });
  });
  it("keeps only what signing in needs, in a file nobody else can read, and never replaces it", async () => {
    const made = { client_id: "id", client_secret: "secret", html_url: "https://github.com/apps/x", pem: "private key", webhook_secret: "w" };
    answers(made, { ...made, client_id: "other" });
    await keepApp("once");
    expect(JSON.parse(await readFile(file, "utf8"))).toEqual({ client_id: "id", client_secret: "secret", html_url: "https://github.com/apps/x" });
    expect((await stat(file)).mode & 0o777).toBe(0o600);
    await expect(keepApp("twice")).rejects.toThrow("already on");
    expect(await askGitHub("state", "v")).toContain("client_id=id&state=state&code_challenge=");
    expect(await askGitHub("state", "v")).not.toContain("secret");
  });
});

describe("who GitHub says it is", () => {
  it("reads the person, and refuses an old code", async () => {
    const sent = answers({ access_token: "t" }, { id: 11, login: "ada", name: null, email: "x@example.com" }, { error: "bad_verification_code" });
    expect(await whoIs("code", "verifier")).toEqual({ id: 11, login: "ada", name: "ada" });
    expect(JSON.parse(String(sent.mock.calls[0]![1].body))).toMatchObject({ code: "code", code_verifier: "verifier" });
    await expect(whoIs("old", "verifier")).rejects.toThrow("too old");
  });
});

describe("the account behind a GitHub person", () => {
  it("makes one account, and opens the same one after the GitHub name changed", async () => {
    const first = await enterWithGitHub(ada);
    expect((await enterWithGitHub({ ...ada, login: "ada-new" })).id).toBe(first.id);
    expect(await githubLogin(first.id)).toBe("ada-new");
    expect(await one("SELECT 1 FROM users WHERE id = $1 AND is_owner", [first.id])).toBeUndefined();
    await expect(signIn({ email: first.email, password: "anything at all" })).rejects.toThrow("wrong");
  });
  it("connects the person who is signed in, and never takes an account from someone else", async () => {
    await expect(enterWithGitHub(ada, owner)).rejects.toThrow("another CAD account");
    expect((await enterWithGitHub({ id: 22, login: "boss", name: "Boss" }, owner)).id).toBe(owner.id);
    expect((await enterWithGitHub({ id: 22, login: "boss", name: "Boss" })).id).toBe(owner.id);
    await expect(enterWithGitHub({ id: 33, login: "third", name: "Third" }, owner)).rejects.toThrow("different GitHub account");
  });
  it("keeps a CAD with an invite code closed, and holds the hourly limit", async () => {
    vi.stubEnv("CAD_SIGNUP_CODE", "code");
    await expect(enterWithGitHub({ id: 44, login: "d", name: "D" })).rejects.toThrow("invitation");
    vi.stubEnv("CAD_SIGNUP_CODE", ""); vi.stubEnv("CAD_ACCOUNTS_PER_HOUR", "0");
    await expect(enterWithGitHub({ id: 44, login: "d", name: "D" })).rejects.toThrow("Many people");
  });
});
