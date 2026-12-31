import { one, query, type Tx } from "./db";

/**
 * Anyone can sign up, and all work is paid by the owner of this CAD. These limits keep that affordable.
 * They do not apply to the owner. A day is the last 24 hours.
 */
export class LimitError extends Error {}

const setting = (name: string, usual: number) => { const n = Number(process.env[name] || NaN); return Number.isInteger(n) && n >= 0 ? n : usual; };
export const limits = () => ({
  builds: setting("CAD_BUILDS_PER_PERSON", 2), allBuilds: setting("CAD_BUILDS_PER_DAY", 20),
  messages: setting("CAD_MESSAGES_PER_PERSON", 20), allMessages: setting("CAD_MESSAGES_PER_DAY", 200),
  learnings: setting("CAD_LEARNINGS_PER_PERSON", 3), allLearnings: setting("CAD_LEARNINGS_PER_DAY", 40),
  accounts: setting("CAD_ACCOUNTS_PER_HOUR", 40),
});

const direct: Tx = { query: async <T,>(sql: string, params?: unknown[]) => ({ rows: await query<T>(sql, params) }) };
const KINDS = { projects: ["builds", "allBuilds"], runs: ["messages", "allMessages"], learnings: ["learnings", "allLearnings"] } as const;

async function count(table: keyof typeof KINDS, userId: string, db: Tx): Promise<{ owner: boolean; mine: number; all: number }> {
  const { rows } = await db.query<{ owner: boolean; mine: number; all: number }>(
    `SELECT EXISTS (SELECT 1 FROM users WHERE id = $1 AND is_owner) AS owner, count(*) FILTER (WHERE t.user_id = $1)::int AS mine, count(*)::int AS "all"
     FROM ${table} t JOIN users u ON u.id = t.user_id WHERE NOT u.is_owner AND t.created_at > now() - interval '24 hours'`, [userId]);
  return rows[0]!;
}

/** Throws when this person, or everyone together, has used up the day. Call it in the transaction that stores the new row. */
export async function allow(table: keyof typeof KINDS, userId: string, db: Tx = direct): Promise<void> {
  const [own, total] = KINDS[table], max = limits(), n = await count(table, userId, db);
  if (n.owner) return;
  const what = { projects: ["new projects", "build"], runs: ["messages", "answer"], learnings: ["learning rounds", "learn"] }[table];
  if (n.mine >= max[own]) throw new LimitError(`You have used your ${max[own]} ${what[0]} for today. You can go on when 24 hours have passed.`);
  if (n.all >= max[total]) throw new LimitError(`CAD has reached what it can ${what[1]} in one day for everyone. Try again tomorrow.`);
}

/** New projects this person can still start today. Undefined for the owner, who has no limit. */
export async function buildsLeft(userId: string): Promise<number | undefined> {
  const n = await count("projects", userId, direct), max = limits();
  return n.owner ? undefined : Math.max(0, Math.min(max.builds - n.mine, max.allBuilds - n.all));
}

export async function allowAccount(): Promise<void> {
  const recent = await one<{ n: number }>("SELECT count(*)::int AS n FROM users WHERE created_at > now() - interval '1 hour'");
  if ((recent?.n ?? 0) >= limits().accounts) throw new LimitError("Many people are joining right now. Try again in an hour.");
}
