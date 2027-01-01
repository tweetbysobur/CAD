import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { AuthError, type GitHubPerson } from "./auth";

/**
 * Sign in with GitHub. CAD asks GitHub who the person is and for nothing else, then drops the key it got.
 * The owner turns this on with one button: GitHub makes the app, and its secret goes straight to this server.
 */
const app = z.object({ client_id: z.string().min(1), client_secret: z.string().min(1), html_url: z.string() });
type App = z.infer<typeof app>;
const file = () => process.env.CAD_GITHUB_APP_FILE || path.join(/* turbopackIgnore: true */ path.dirname(process.env.CAD_DATA_DIR ?? ".data/pg"), "github-app.json");

export async function githubApp(): Promise<App | undefined> {
  const text = await readFile(/* turbopackIgnore: true */ file(), "utf8").catch((error) => { if (error.code === "ENOENT") return undefined; throw error; });
  return text === undefined ? undefined : app.parse(JSON.parse(text));
}
export const githubSignIn = async () => Boolean(await githubApp());

export const manifest = (origin: string) => JSON.stringify({
  name: "CAD builds your way",
  url: origin,
  description: "Sign in to CAD. It sees your public profile and nothing else.",
  redirect_url: `${origin}/api/github/made`,
  callback_urls: [`${origin}/api/github/back`],
  public: true,
  default_permissions: {},
});

async function ask(url: string, init: RequestInit): Promise<unknown> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000), headers: { accept: "application/json", "user-agent": "cad", ...init.headers } }).catch(() => undefined);
  if (!response?.ok) throw new AuthError("GitHub did not answer as expected. Try again.");
  return response.json();
}

/** GitHub made the app and sent the owner back with a code that works once. */
export async function keepApp(code: string): Promise<void> {
  const made = app.safeParse(await ask(`https://api.github.com/app-manifests/${encodeURIComponent(code)}/conversions`, { method: "POST" }));
  if (!made.success) throw new AuthError("GitHub did not answer as expected. Try again.");
  // wx: an app that is already there is never replaced.
  await writeFile(/* turbopackIgnore: true */ file(), JSON.stringify(made.data), { mode: 0o600, flag: "wx" }).catch((error) => {
    throw error.code === "EEXIST" ? new AuthError("GitHub sign-in is already on.") : error;
  });
}

export async function askGitHub(state: string, verifier: string): Promise<string> {
  const made = await githubApp();
  if (!made) throw new AuthError("GitHub sign-in is not on yet.");
  return `https://github.com/login/oauth/authorize?${new URLSearchParams({
    client_id: made.client_id, state, code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256",
  })}`;
}

export async function whoIs(code: string, verifier: string): Promise<GitHubPerson> {
  const made = await githubApp();
  if (!made) throw new AuthError("GitHub sign-in is not on yet.");
  // GitHub answers 200 with an error inside when a code is old or wrong.
  const key = z.object({ access_token: z.string() }).safeParse(await ask("https://github.com/login/oauth/access_token", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ client_id: made.client_id, client_secret: made.client_secret, code, code_verifier: verifier }),
  }));
  if (!key.success) throw new AuthError("That sign-in is too old. Try again.");
  const person = z.object({ id: z.number().int().positive(), login: z.string().min(1), name: z.string().nullish() })
    .safeParse(await ask("https://api.github.com/user", { headers: { authorization: `Bearer ${key.data.access_token}` } }));
  if (!person.success) throw new AuthError("GitHub did not answer as expected. Try again.");
  return { id: person.data.id, login: person.data.login, name: (person.data.name?.trim() || person.data.login).slice(0, 80) };
}
