import { z } from "zod";
import { audit } from "./auth";
import { one, query } from "./db";

export const CATEGORIES = {
  identity: "Who you are",
  skills: "Skills",
  technical: "Tools and stack",
  design: "Design",
  code: "Code",
  method: "How you work",
  docs: "Documents",
} as const;
export type Category = keyof typeof CATEGORIES;
export const category = z.enum(Object.keys(CATEGORIES) as [Category, ...Category[]]);

export type Evidence = { label: string; url?: string };
export type Rule = {
  id: string; category: Category; kind: "stated" | "observed" | "inferred" | "project" | "temporary";
  statement: string; confidence: number; evidence: Evidence[]; project_id: string | null; updated_at: Date;
};

const COLUMNS = "id, category, kind, statement, confidence, evidence, project_id, updated_at";
export const statement = z.string().trim().min(3, "Write the rule in a few words.").max(400);

export const listRules = (userId: string) =>
  query<Rule>(`SELECT ${COLUMNS} FROM rules WHERE user_id = $1 ORDER BY category, confidence DESC, created_at`, [userId]);

/** Something the person said themselves. It outranks anything CAD observes. */
export async function stateRule(userId: string, input: { category: Category; statement: string; from: string; projectId?: string }): Promise<Rule> {
  const rule = await one<Rule>(
    `INSERT INTO rules (user_id, project_id, category, kind, statement, confidence, evidence) VALUES ($1, $2, $3, $4, $5, 1, $6) RETURNING ${COLUMNS}`,
    [userId, input.projectId ?? null, input.category, input.projectId ? "project" : "stated", input.statement, JSON.stringify([{ label: input.from }])],
  );
  await audit(userId, "rule_added", rule!.id);
  return rule!;
}

/** A correction turns the rule into the person's own statement. A project rule stays with its project. */
export async function correctRule(userId: string, id: string, text: string): Promise<boolean> {
  const rows = await query(
    `UPDATE rules SET statement = $3, kind = CASE WHEN kind = 'project' THEN kind ELSE 'stated' END, confidence = 1,
     evidence = evidence || '[{"label":"Corrected by you"}]'::jsonb, updated_at = now() WHERE id = $1 AND user_id = $2 RETURNING id`,
    [id, userId, text],
  );
  if (rows.length) await audit(userId, "rule_corrected", id);
  return rows.length > 0;
}

/** The person agrees with a rule CAD worked out. From then on it counts as their own. */
export async function keepRule(userId: string, id: string): Promise<boolean> {
  const rows = await query(
    `UPDATE rules SET kind = 'stated', confidence = 1, evidence = evidence || '[{"label":"You said this is right"}]'::jsonb, updated_at = now()
     WHERE id = $1 AND user_id = $2 AND kind IN ('observed','inferred') RETURNING id`, [id, userId]);
  if (rows.length) await audit(userId, "rule_kept", id);
  return rows.length > 0;
}

export async function removeRule(userId: string, id: string): Promise<boolean> {
  // A learned rule is remembered as removed, so learning again does not bring it back.
  const rows = await query(
    `WITH gone AS (DELETE FROM rules WHERE id = $1 AND user_id = $2 RETURNING user_id, signal),
      kept AS (INSERT INTO dismissed_signals SELECT user_id, signal FROM gone WHERE signal IS NOT NULL ON CONFLICT DO NOTHING)
     SELECT 1 FROM gone`, [id, userId]);
  if (rows.length) await audit(userId, "rule_removed", id);
  return rows.length > 0;
}

/**
 * The rules that bear on a request, best first. Words are matched with Postgres full text search.
 * Rules of another project never come back.
 */
export const findRules = (userId: string, text: string, projectId: string | null, limit = 12) =>
  query<Rule>(
    `WITH words AS (SELECT NULLIF(replace(plainto_tsquery('english', $2)::text, '&', '|'), '')::tsquery AS q)
     SELECT ${COLUMNS} FROM rules, words
     WHERE user_id = $1 AND (project_id IS NULL OR project_id = $3)
     ORDER BY COALESCE(ts_rank(to_tsvector('english', category || ' ' || statement), q), 0) DESC,
       (project_id IS NOT NULL) DESC, (kind = 'stated') DESC, confidence DESC, created_at
     LIMIT $4`,
    [userId, text, projectId, limit],
  );
