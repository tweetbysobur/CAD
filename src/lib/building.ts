import { one, query } from "./db";
import type { Evidence } from "./rules";
import { inspect, readWorkspaceFiles, type Step, writeFile } from "./workspace";

export type Reason = { statement: string; evidence: Evidence[] };
export type ProjectFile = { path: string; content: string; rules: Reason[]; updated_at: Date };
export type Command = { id: number; purpose: string; command: string; exit_code: number | null; output: string; duration_ms: number; created_at: Date };

export const listFiles = (userId: string, projectId: string) =>
  query<Omit<ProjectFile, "content">>("SELECT path, rules, updated_at FROM project_files WHERE user_id = $1 AND project_id = $2 ORDER BY path", [userId, projectId]);
export const getFile = (userId: string, projectId: string, path: string) =>
  one<ProjectFile>("SELECT path, content, rules, updated_at FROM project_files WHERE user_id = $1 AND project_id = $2 AND path = $3", [userId, projectId, path]);
export const saveFile = (userId: string, projectId: string, path: string, content: string, rules: Reason[]) =>
  query(`INSERT INTO project_files (user_id, project_id, path, content, rules) VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (project_id, path) DO UPDATE SET content = EXCLUDED.content, updated_at = now(),
      rules = CASE WHEN EXCLUDED.rules = '[]'::jsonb THEN project_files.rules ELSE EXCLUDED.rules END`, [userId, projectId, path, content, JSON.stringify(rules)]);

export const listCommands = (userId: string, projectId: string, limit = 30) =>
  query<Command>("SELECT id, purpose, command, exit_code, output, duration_ms, created_at FROM commands WHERE user_id = $1 AND project_id = $2 ORDER BY id DESC LIMIT $3", [userId, projectId, limit]);

export type Picture = { screen: "phone" | "wide"; taken_at: Date };
export const listPictures = (userId: string, projectId: string) =>
  query<Picture>("SELECT screen, taken_at FROM project_pictures WHERE user_id = $1 AND project_id = $2 ORDER BY screen DESC", [userId, projectId]);
export const getPicture = (userId: string, projectId: string, screen: string) =>
  one<{ jpeg: string }>("SELECT jpeg FROM project_pictures WHERE user_id = $1 AND project_id = $2 AND screen = $3", [userId, projectId, screen]);

/** Looks at the running app in a real browser. It keeps pictures of the front page as a visitor first sees it, and others only until there is one. */
export async function look(userId: string, projectId: string, path: string, steps: Step[], signal?: AbortSignal) {
  const { shots: _, ...seen } = await view(userId, projectId, path, steps, signal);
  return seen;
}
/** The same, with the pictures. */
export async function view(userId: string, projectId: string, path: string, steps: Step[], signal?: AbortSignal) {
  const { shots, ...seen } = await inspect(userId, projectId, path, steps, signal);
  const front = path === "/" && !steps.length;
  for (const [screen, jpeg] of Object.entries(shots)) {
    await query(`INSERT INTO project_pictures (user_id, project_id, screen, jpeg) VALUES ($1, $2, $3, $4)
      ON CONFLICT (project_id, screen) ${front ? "DO UPDATE SET jpeg = EXCLUDED.jpeg, taken_at = now()" : "DO NOTHING"}`, [userId, projectId, screen, jpeg]);
  }
  return { ...seen, shots };
}

/** The project as it is now, code before everything else, for a check against the rules. */
export async function readProject(userId: string, projectId: string, signal?: AbortSignal): Promise<{ path: string; content: string }[]> {
  const names = (await listFiles(userId, projectId)).map((f) => f.path).filter((p) => !p.startsWith("art/"));
  const order = (p: string) => (/(^|\/)docs\//.test(p) ? 2 : /test|spec/.test(p) ? 1 : 0);
  const now = await readWorkspaceFiles(userId, projectId, names, signal);
  return names.sort((a, b) => order(a) - order(b)).flatMap((path) => (now.has(path) ? [{ path, content: now.get(path)! }] : []));
}

/** Puts the kept files back when the workspace has none of them, which happens when it was replaced. Says how many. */
export async function restoreFiles(userId: string, projectId: string, signal?: AbortSignal): Promise<number> {
  const files = await query<{ path: string; content: string }>("SELECT path, content FROM project_files WHERE user_id = $1 AND project_id = $2", [userId, projectId]);
  if (!files.length || (await readWorkspaceFiles(userId, projectId, files.map((f) => f.path), signal)).size) return 0;
  for (let i = 0; i < files.length; i += 8) await Promise.all(files.slice(i, i + 8).map((f) => writeFile(userId, projectId, f.path, f.content, signal)));
  return files.length;
}

/** Commands can change files too. This brings the stored copies up to date with the workspace. */
export async function syncFiles(userId: string, projectId: string): Promise<void> {
  const files = await query<{ path: string; content: string }>("SELECT path, content FROM project_files WHERE user_id = $1 AND project_id = $2", [userId, projectId]);
  if (!files.length) return;
  const now = await readWorkspaceFiles(userId, projectId, files.map((f) => f.path));
  // Nothing at all means the workspace was replaced, not that the person's files were removed.
  if (!now.size) return;
  for (const f of files) {
    const text = now.get(f.path);
    if (text === undefined) await query("DELETE FROM project_files WHERE user_id = $1 AND project_id = $2 AND path = $3", [userId, projectId, f.path]);
    else if (text !== f.content) await query("UPDATE project_files SET content = $4, updated_at = now() WHERE user_id = $1 AND project_id = $2 AND path = $3", [userId, projectId, f.path, text]);
  }
}
