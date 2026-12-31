import { randomBytes } from "node:crypto";
import { FROM_YOUR_WORK } from "./agent/tools";
import { listCommands, listFiles, type ProjectFile, type Reason } from "./building";
import { one, query } from "./db";
import { isPublic } from "./learn/github";
import { listTasks } from "./projects";
import type { Evidence } from "./rules";

const repoOf = (e: Evidence) => /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)/.exec(e.url ?? "")?.[1];

/** Makes a read only page for a project. Asks GitHub which of the repositories behind it are public. */
export async function share(userId: string, projectId: string, check: (repo: string) => Promise<boolean> = isPublic): Promise<string | undefined> {
  const files = await listFiles(userId, projectId);
  if (!files.length) return;
  const repos = [...new Set(files.flatMap((f) => f.rules.flatMap((r) => r.evidence.flatMap((e) => repoOf(e) ?? []))))];
  const open = await Promise.all(repos.map((r) => check(r).catch(() => false)));
  const row = await one<{ share_key: string }>("UPDATE projects SET share_key = COALESCE(share_key, $3), public_repos = $4 WHERE user_id = $1 AND id = $2 RETURNING share_key",
    [userId, projectId, randomBytes(9).toString("base64url"), JSON.stringify(repos.filter((_, i) => open[i]))]);
  return row?.share_key;
}
/** The old link stops working for good. Sharing again gives a new one. */
export const unshare = (userId: string, projectId: string) => query("UPDATE projects SET share_key = NULL, public_repos = '[]' WHERE user_id = $1 AND id = $2", [userId, projectId]);
export const shareKey = async (userId: string, projectId: string) =>
  (await one<{ share_key: string | null }>("SELECT share_key FROM projects WHERE user_id = $1 AND id = $2", [userId, projectId]))?.share_key ?? undefined;

type Shared = { id: string; user_id: string; name: string; goal: string; public_repos: string[] };
const KEY = /^[\w-]{12}$/;
const find = async (key: string) => (KEY.test(key) ? one<Shared>("SELECT id, user_id, name, goal, public_repos FROM projects WHERE share_key = $1", [key]) : undefined);

/** Names and links only what is public. Commits and files of other repositories stay unnamed. */
const cleaned = (rules: Reason[], open: string[]): Reason[] => rules.map((r) => {
  const known = r.evidence.filter((e) => open.includes(repoOf(e) ?? ""));
  return { statement: r.statement, evidence: known.length ? known : [{ label: r.evidence.some((e) => e.url) ? r.evidence.some((e) => e.url?.startsWith("https://app.box.com/")) ? "From a private document" : "From a private project" : "Said by the person" }] };
});

export async function sharedProject(key: string) {
  const p = await find(key);
  if (!p) return;
  const [files, tasks, commands, pictures, time] = await Promise.all([
    listFiles(p.user_id, p.id), listTasks(p.user_id, p.id), listCommands(p.user_id, p.id, 100),
    query<{ screen: string; taken_at: Date }>("SELECT screen, taken_at FROM project_pictures WHERE project_id = $1 ORDER BY screen DESC", [p.id]),
    // All the time CAD worked on it, changes after the first build included.
    one<{ seconds: number | null }>("SELECT sum(extract(epoch FROM (SELECT max(created_at) FROM run_events e WHERE e.run_id = r.id) - r.created_at))::int AS seconds FROM runs r JOIN conversations c ON c.id = r.conversation_id WHERE c.project_id = $1 AND r.status <> 'running'", [p.id]),
  ]);
  const clean = files.map((f) => ({ path: f.path, rules: cleaned(f.rules, p.public_repos) }));
  const choices = new Map<string, Reason & { files: string[] }>();
  for (const f of clean) for (const r of f.rules) {
    const known = choices.get(r.statement) ?? { ...r, files: [] };
    known.files.push(f.path);
    known.evidence = [...known.evidence, ...r.evidence.filter((e) => !known.evidence.some((k) => k.url === e.url && k.label === e.label))];
    choices.set(r.statement, known);
  }
  // First the rules this person wrote down, then counted habits, then what a visitor cannot follow to its source.
  const linked = (r: Reason) => (r.statement === FROM_YOUR_WORK && r.evidence.some((e) => e.url) ? 3 : r.evidence.some((e) => e.url && e.label.startsWith("Written")) ? 2 : Number(r.evidence.some((e) => e.url)));
  return { name: p.name, goal: p.goal, files: clean, tasks, commands: commands.reverse(), pictures, seconds: time?.seconds ?? undefined, choices: [...choices.values()].sort((a, b) => linked(b) - linked(a) || b.files.length - a.files.length) };
}
export async function sharedFile(key: string, path: string) {
  const p = await find(key);
  const file = p && (await one<ProjectFile>("SELECT path, content, rules FROM project_files WHERE project_id = $1 AND path = $2", [p.id, path]));
  return file && { project: p.name, path: file.path, content: file.content, rules: cleaned(file.rules, p.public_repos) };
}
export async function sharedPicture(key: string, screen: string) {
  const p = await find(key);
  return p && one<{ jpeg: string }>("SELECT jpeg FROM project_pictures WHERE project_id = $1 AND screen = $2", [p.id, screen]);
}
