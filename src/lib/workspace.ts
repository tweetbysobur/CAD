import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { BROWSER_CHECK } from "./browser-check";

/**
 * A person's workspace: a Sprite of their own where CAD builds. It holds no key, it can reach
 * only the hosts below, and the connectors refuse it because of its name.
 */
export class WorkspaceError extends Error {}

const API = () => process.env.SPRITES_API_URL ?? "https://api.sprites.dev/v1";
const HOSTS = ["registry.npmjs.org", "fonts.googleapis.com", "fonts.gstatic.com"];
const HOME = "/home/sprite/projects";
/** The connection to the API closes after five silent minutes, so a command gets less. */
export const MAX_SECONDS = 280;
const OUTPUT = 6000;
const TOOLS = "/home/sprite/tools/browser";
const BROWSER = "@sparticuz/chromium@158.0.1 playwright-core@1.66.1 dejavu-fonts-ttf@2.37.3";
// A Sprite has no fonts, and the browser crashes when it needs one the page does not bring.
const FONTS = `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>${TOOLS}/node_modules/dejavu-fonts-ttf/ttf</dir><cachedir>/tmp/fontcache</cachedir></fontconfig>`;

export const workspaceReady = () => Boolean(process.env.SPRITES_TOKEN);
/** The token may only touch names that start with `build-`. */
export const spriteFor = (userId: string) => `build-${createHash("sha256").update(userId).digest("hex").slice(0, 16)}`;
export const folder = (projectId: string) => `${HOME}/${projectId}`;

async function api(method: string, url: string, body?: unknown, signal?: AbortSignal): Promise<Response> {
  if (!workspaceReady()) throw new WorkspaceError("CAD has no key to create workspaces yet.");
  const limit = AbortSignal.timeout((MAX_SECONDS + 20) * 1000);
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(API() + url, {
      method,
      signal: signal ? AbortSignal.any([signal, limit]) : limit,
      headers: { authorization: `Bearer ${process.env.SPRITES_TOKEN}`, "sprites-api-version": "2026-12-01", ...(typeof body === "string" ? {} : { "content-type": "application/json" }) },
      body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    });
    // 409 means the Sprite is still busy with an earlier change.
    if (![409, 429, 502, 503].includes(response.status) || attempt === 4) return response;
    await response.body?.cancel();
    await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
  }
}

async function expectOk(response: Response, doing: string): Promise<Response> {
  if (response.ok) return response;
  const reply = await response.text();
  console.error("sprites api", doing, response.status, reply.slice(0, 500));
  if (reply.includes('"free_plan_limit"')) throw new WorkspaceError("CAD has no free workspace right now, so it cannot build this yet. Its Fly.io plan allows no more Sprites. Your rules are saved. Try again later.");
  throw new WorkspaceError(`The workspace could not ${doing}. Fly.io answered with error ${response.status}.`);
}

const opening = new Map<string, Promise<string>>();
/** Creates the workspace on first use, and closes its network to everything but the hosts above. */
export function openWorkspace(userId: string): Promise<string> {
  const name = spriteFor(userId);
  const ready = opening.get(name) ?? (async () => {
    const found = await api("GET", `/sprites/${name}`);
    if (found.status === 404) await expectOk(await api("POST", "/sprites", { name }), "be created");
    else await expectOk(found, "be opened");
    // Also when it exists: creation may have stopped before this step.
    await expectOk(await api("POST", `/sprites/${name}/policy/network`, { rules: HOSTS.map((domain) => ({ action: "allow", domain })) }), "be closed off");
    return name;
  })();
  opening.set(name, ready);
  ready.catch(() => opening.delete(name));
  return ready;
}

/** A path inside the project. Anything that would leave it is refused. */
export function inside(file: string): string {
  const clean = path.posix.normalize(file.replace(/^\.\//, ""));
  if (!clean || clean === "." || clean.startsWith("/") || clean.startsWith("..") || /[\0\n]/.test(clean)) throw new WorkspaceError(`"${file}" is not a path inside the project.`);
  return clean;
}

export async function writeFile(userId: string, projectId: string, file: string, content: string, signal?: AbortSignal): Promise<void> {
  const name = await openWorkspace(userId);
  const query = new URLSearchParams({ path: `${folder(projectId)}/${inside(file)}`, mkdirParents: "true" });
  await expectOk(await api("PUT", `/sprites/${name}/fs/write?${query}`, content, signal), "save a file");
}

/** Everything a command printed, uncut. */
async function printed(response: Response): Promise<string> {
  let text = "", failed = "";
  for (const line of (await response.text()).split("\n")) {
    if (!line.trim()) continue;
    const event = JSON.parse(line) as { type: string; data?: string; error?: { code: string } };
    if (event.type === "stdout") text += event.data ?? "";
    if (event.type === "error") { console.error("a workspace command did not run", event.error); failed = event.error?.code ?? "unknown"; }
  }
  // An empty answer once hid that no full-size picture was ever drawn.
  if (failed && !text) throw new WorkspaceError(`The workspace refused a command (${failed}).`);
  return text;
}

/** Reads files exactly as they are now. Missing files, and files over 400 KB, are left out. */
export async function readWorkspaceFiles(userId: string, projectId: string, files: string[], signal?: AbortSignal): Promise<Map<string, string>> {
  if (files.length > 40) return new Map([...(await readWorkspaceFiles(userId, projectId, files.slice(0, 40), signal)), ...(await readWorkspaceFiles(userId, projectId, files.slice(40), signal))]);
  const name = await openWorkspace(userId);
  const script = `const fs=require("fs"),out={};for(const f of JSON.parse(process.argv[1])){try{if(fs.statSync(f).size<4e5)out[f]=fs.readFileSync(f,"utf8")}catch{}}process.stdout.write(JSON.stringify(out))`;
  const response = await expectOk(await api("POST", `/sprites/${name}/exec`, {
    argv: ["/bin/bash", "-lc", `mkdir -p "$1" && cd "$1" && node -e "$2" "$3"`, "cad", folder(projectId), script, JSON.stringify(files.map(inside))], timeout_ms: 30_000,
  }, signal), "read files");
  const text = await printed(response);
  return new Map(Object.entries(JSON.parse(text || "{}") as Record<string, string>));
}
export const readWorkspaceFile = async (userId: string, projectId: string, file: string, signal?: AbortSignal) =>
  (await readWorkspaceFiles(userId, projectId, [file], signal)).get(inside(file));

export type Result = { exitCode: number | null; output: string; durationMs: number };

/** Runs a shell command in the project folder. A command that fails is a result, not an error. */
export async function run(userId: string, projectId: string, command: string, seconds: number, signal?: AbortSignal): Promise<Result> {
  const name = await openWorkspace(userId);
  const started = Date.now();
  const response = await expectOk(await api("POST", `/sprites/${name}/exec`, {
    argv: ["/bin/bash", "-lc", // With pipefail, "npm test | tail" still fails when the tests do.
      `mkdir -p "$1" && cd "$1" && set -o pipefail && eval "$2" 2>&1`, "cad", folder(projectId), command],
    env: { CI: "1", NEXT_TELEMETRY_DISABLED: "1", NO_COLOR: "1" },
    timeout_ms: Math.min(seconds, MAX_SECONDS) * 1000,
  }, signal), "run the command");

  let output = "", exitCode: number | null = null, problem = "";
  for (const line of (await response.text()).split("\n")) {
    if (!line.trim()) continue;
    const event = JSON.parse(line) as { type: string; data?: string; exit_status?: number; error?: { code: string } };
    if (event.type === "stdout" || event.type === "stderr") output += event.data ?? "";
    if (event.type === "exec") exitCode = event.exit_status ?? null;
    if (event.type === "error") problem = event.error?.code === "exec_timeout" ? `Stopped after ${seconds} seconds.` : "The workspace cut this command off.";
  }
  const text = output.replace(/\u001b\[[0-9;?]*[A-Za-z]/g, "").replace(/\0/g, "").trim();
  // The end of the output says what happened, and the start says what ran.
  const short = text.length > OUTPUT ? `${text.slice(0, 1000)}\n[${text.length - OUTPUT} characters left out]\n${text.slice(1000 - OUTPUT)}` : text;
  return { exitCode, output: [short, problem].filter(Boolean).join("\n"), durationMs: Date.now() - started };
}

export type Step = { do: "open" | "click" | "fill" | "see" | "not see" | "reload"; target?: string; value?: string };
/** The workspace is not trusted, so only real pictures of a sane size are taken from it. */
const picture = z.string().max(1_500_000).regex(/^\/9j\/[A-Za-z0-9+/]+={0,2}$/);
const inspection = z.object({ problems: z.array(z.string()), done: z.array(z.string()), notes: z.array(z.string()), styled: z.boolean(), shots: z.object({ phone: picture, wide: picture }).partial() });

/** Opens the running app in a real browser. The browser comes from npm, so the network stays closed. */
export async function inspect(userId: string, projectId: string, path: string, steps: Step[], signal?: AbortSignal): Promise<z.infer<typeof inspection>> {
  const name = await openWorkspace(userId);
  // Fly.io refuses long command arguments, so the script goes over as a file.
  await expectOk(await api("PUT", `/sprites/${name}/fs/write?path=${encodeURIComponent(`${TOOLS}/check.mjs`)}&mkdirParents=true`, BROWSER_CHECK, signal), "save the browser check");
  const response = await expectOk(await api("POST", `/sprites/${name}/exec`, {
    argv: ["/bin/bash", "-lc", `mkdir -p "$1" && cd "$1" && { [ -d node_modules/dejavu-fonts-ttf ] || npm install --no-audit --no-fund ${BROWSER} >&2; } && printf %s "$3" > fonts.conf && FONTCONFIG_FILE="$1/fonts.conf" node check.mjs "$2"`,
      "cad", TOOLS, JSON.stringify({ path, steps }), FONTS],
    timeout_ms: 150_000,
  }, signal), "open a browser");
  const text = await printed(response);
  try {
    return inspection.parse(JSON.parse(text));
  } catch {
    console.error("browser check gave no result", text.slice(0, 300));
    throw new WorkspaceError("The browser check gave no result.");
  }
}

const SHARP = "sharp@0.35";
/** Draws a scene file with CAD's drawing tool and gives a small picture of it back. */
export async function drawScene(userId: string, projectId: string, scene: string, target: string, draft: boolean, signal?: AbortSignal): Promise<{ jpeg?: string; output: string }> {
  const name = await openWorkspace(userId), kit = "/home/sprite/tools/draw";
  await expectOk(await api("PUT", `/sprites/${name}/fs/write?path=${encodeURIComponent(`${kit}/scene.mjs`)}&mkdirParents=true`, readFileSync(path.join(process.cwd(), "scripts/scene.mjs"), "utf8"), signal), "save the drawing tool");
  const response = await expectOk(await api("POST", `/sprites/${name}/exec`, {
    argv: ["/bin/bash", "-lc", `cd "$1" && { [ -d node_modules/sharp ] || npm install --no-audit --no-fund ${SHARP} >/dev/null 2>&1; } && mkdir -p "$(dirname "$2/$4")" && rm -f preview.jpg && if node scene.mjs "$2/$3" "$2/$4" preview.jpg $5 > out.txt 2>&1; then echo "OK $(base64 -w0 preview.jpg)"; else head -c 1500 out.txt; fi`,
      "cad", kit, folder(projectId), inside(scene), inside(target), draft ? "--draft" : "--full"],
    timeout_ms: 200_000,
  }, signal), "draw the picture");
  const text = (await printed(response)).trim(), jpeg = picture.safeParse(text.slice(3));
  return text.startsWith("OK ") && jpeg.success ? { jpeg: jpeg.data, output: "Drawn." } : { output: text.slice(0, 1500) || "The drawing tool gave no answer." };
}

/** True for commands that may open the app's database or replace its built files. Too often is only a short wait. Too rarely loses data. */
export const needsAppPaused = (command: string) =>
  /pglite|\bdata\/|\bmigrat|\bseed|\bbuild\b|\b(node|tsx|bun|deno)\s|\b(next|run|vite|npm)\s+(dev|start|preview|serve)\b/i.test(command);

/**
 * Two programs that open one database file damage it, and a running server breaks when a build
 * replaces its files. So the app stops for such work, and starts again however the work ends.
 */
export async function whileAppPaused<T>(userId: string, work: () => Promise<T>): Promise<T> {
  const app = `/sprites/${await openWorkspace(userId)}/services/app`;
  await expectOk(await api("POST", `${app}/stop`, {}), "pause the app");
  try { return await work(); } finally {
    await expectOk(await api("POST", `${app}/start`, {}), "start the app again");
    // Whoever looks next should find it answering. After 20 seconds they see for themselves what is wrong.
    const wait = "for i in $(seq 40); do (echo > /dev/tcp/127.0.0.1/8080) 2>/dev/null && break; sleep 0.5; done";
    await api("POST", app.replace(/\/services\/app$/, "/exec"), { argv: ["/bin/bash", "-c", wait], timeout_ms: 30_000 }).then((r) => r.text()).catch(() => {});
  }
}

/** Keeps the project's app running on the workspace's web address. One app at a time has that address. */
export async function serve(userId: string, projectId: string, command: string): Promise<string> {
  const name = await openWorkspace(userId);
  await expectOk(await api("PUT", `/sprites/${name}/services/app`, {
    endpoint: { port: 8080, protocol: "http" }, restart: "always",
    process: { argv: ["/bin/bash", "-lc", `cd "$1" && export PORT=8080 NODE_ENV=production && exec bash -c "$2" > "$1.log" 2>&1`, "cad", folder(projectId), command] },
  }), "start the app");
  await expectOk(await api("POST", `/sprites/${name}/services/app/restart`, {}), "start the app");
  const sprite = (await (await expectOk(await api("GET", `/sprites/${name}`), "be opened")).json()) as { url?: string };
  if (!sprite.url) throw new WorkspaceError("The workspace has no web address.");
  return sprite.url;
}
