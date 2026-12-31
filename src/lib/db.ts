import { PGlite } from "@electric-sql/pglite";
import { mkdir, readdir, readFile } from "node:fs/promises";
import path from "node:path";

const DIR = process.env.CAD_DATA_DIR ?? ".data/pg";
const MIGRATIONS = path.join(process.cwd(), "migrations");

async function open(): Promise<PGlite> {
  if (!DIR.startsWith("memory://")) await mkdir(path.dirname(DIR), { recursive: true });
  const db = await PGlite.create(DIR);
  await db.exec("CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  const done = new Set((await db.query<{ name: string }>("SELECT name FROM migrations")).rows.map((r) => r.name));
  for (const name of (await readdir(MIGRATIONS)).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(name)) continue;
    const sql = await readFile(path.join(MIGRATIONS, name), "utf8");
    await db.transaction(async (tx) => {
      await tx.exec(sql);
      await tx.query("INSERT INTO migrations (name) VALUES ($1)", [name]);
    });
  }
  // Runs that were going stay open, and resumeRuns picks them up. One that keeps stopping CAD is given up.
  await db.query(
    "UPDATE runs SET status = 'failed', error = 'CAD restarted several times during this work and stopped trying. Tell it to continue, and it goes on from here.', finished_at = now() WHERE status IN ('queued','running') AND resumes >= 3",
  );
  await db.query("UPDATE runs SET resumes = resumes + 1 WHERE status IN ('queued','running')");
  await db.query(`UPDATE learnings SET status = 'failed', step = '', notes = '["CAD restarted while it was reading. Start again."]', finished_at = now() WHERE status = 'running'`);
  return db;
}

// The dev server reloads modules, and only one connection may open the data folder.
const shared = globalThis as unknown as { cadDb?: Promise<PGlite> };
const connect = () => (shared.cadDb ??= open());

export async function query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await (await connect()).query<T>(sql, params)).rows;
}

export async function one<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
  return (await query<T>(sql, params))[0];
}

export type Tx = { query<T>(sql: string, params?: unknown[]): Promise<{ rows: T[] }> };
export async function transaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
  return (await connect()).transaction((tx) => work(tx as unknown as Tx));
}
