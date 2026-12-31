import { one, query, transaction } from "./db";

export type Project = { id: string; name: string; goal: string; app_url: string | null; created_at: Date; total: number; done: number; pictured: Date | null; working: boolean };
export type Task = { id: string; position: number; title: string; status: "todo" | "doing" | "done" | "failed"; note: string };

const SELECT = `SELECT p.id, p.name, p.goal, p.app_url, p.created_at,
  (SELECT taken_at FROM project_pictures x WHERE x.project_id = p.id AND x.screen = 'wide') AS pictured,
  EXISTS (SELECT 1 FROM runs r JOIN conversations c ON c.id = r.conversation_id WHERE c.project_id = p.id AND r.status = 'running') AS working,
  count(t.id)::int AS total, (count(t.id) FILTER (WHERE t.status = 'done'))::int AS done
  FROM projects p LEFT JOIN tasks t ON t.project_id = p.id`;

export const listProjects = (userId: string) => query<Project>(`${SELECT} WHERE p.user_id = $1 GROUP BY p.id ORDER BY p.created_at DESC`, [userId]);
export const getProject = (userId: string, id: string) => one<Project>(`${SELECT} WHERE p.user_id = $1 AND p.id = $2 GROUP BY p.id`, [userId, id]);
export const listTasks = (userId: string, projectId: string) =>
  query<Task>("SELECT id, position, title, status, note FROM tasks WHERE user_id = $1 AND project_id = $2 ORDER BY position", [userId, projectId]);

export const lastConversation = async (userId: string, projectId: string) =>
  (await one<{ id: string }>("SELECT id FROM conversations WHERE user_id = $1 AND project_id = $2 ORDER BY updated_at DESC LIMIT 1", [userId, projectId]))?.id;

export async function createProject(userId: string, name: string, goal: string): Promise<{ id: string; name: string }> {
  return (await one<{ id: string; name: string }>("INSERT INTO projects (user_id, name, goal) VALUES ($1, $2, $3) RETURNING id, name", [userId, name, goal]))!;
}

export async function setTask(userId: string, projectId: string, position: number, status: Task["status"], note: string): Promise<boolean> {
  return (await query("UPDATE tasks SET status = $4, note = $5, updated_at = now() WHERE user_id = $1 AND project_id = $2 AND position = $3 RETURNING id", [userId, projectId, position, status, note])).length > 0;
}

/** Adds steps after the ones already there. Finished work is never replaced. */
export async function addTasks(userId: string, projectId: string, titles: string[]): Promise<Task[]> {
  return transaction(async (tx) => {
    const last = (await tx.query<{ n: number }>("SELECT COALESCE(max(position), 0)::int AS n FROM tasks WHERE user_id = $1 AND project_id = $2", [userId, projectId])).rows[0]!.n;
    const added: Task[] = [];
    for (const [i, title] of titles.entries()) {
      const { rows } = await tx.query<Task>(
        "INSERT INTO tasks (user_id, project_id, position, title) VALUES ($1, $2, $3, $4) RETURNING id, position, title, status, note",
        [userId, projectId, last + i + 1, title],
      );
      added.push(rows[0]!);
    }
    return added;
  });
}
