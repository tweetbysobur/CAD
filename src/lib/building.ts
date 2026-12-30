import { one, query } from "./db";
import type { Evidence } from "./rules";
import { readWorkspaceFiles } from "./workspace";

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

/** Commands can change files too. This brings the stored copies up to date with the workspace. */
export async function syncFiles(userId: string, projectId: string): Promise<void> {
  const files = await query<{ path: string; content: string }>("SELECT path, content FROM project_files WHERE user_id = $1 AND project_id = $2", [userId, projectId]);
  if (!files.length) return;
  const now = await readWorkspaceFiles(userId, projectId, files.map((f) => f.path));
  for (const f of files) {
    const text = now.get(f.path);
    if (text === undefined) await query("DELETE FROM project_files WHERE user_id = $1 AND project_id = $2 AND path = $3", [userId, projectId, f.path]);
    else if (text !== f.content) await query("UPDATE project_files SET content = $4, updated_at = now() WHERE user_id = $1 AND project_id = $2 AND path = $3", [userId, projectId, f.path, text]);
  }
}
