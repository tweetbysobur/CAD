import { audit } from "../auth";
import { whileAwake } from "../awake";
import { one, query, transaction } from "../db";
import { allow, LimitError } from "../limits";
import type { Reply, Request } from "../model/gateway";
import { BoxError, boxFileUrl, readBoxFile } from "./box";
import { GitHubError, ownRepos, publicRepos, readFile, snapshot, type Repo } from "./github";
import { habits, worthReading, type Found, type Source } from "./signals";
import { documents, writtenRules, type Document } from "./written";

export const MAX_REPOS = 12;
export const MAX_DOCUMENTS = 8;
export type Learning = { id: string; repos: string[]; status: "running" | "done" | "failed"; step: string; notes: string[]; found: number; created_at: Date };

export const lastLearning = (userId: string, source: "github" | "box" = "github") =>
  one<Learning>("SELECT id, repos, status, step, notes, found, created_at FROM learnings WHERE user_id = $1 AND source = $2 ORDER BY created_at DESC LIMIT 1", [userId, source]);

export const isOwner = async (userId: string) => Boolean(await one("SELECT 1 FROM users WHERE id = $1 AND is_owner", [userId]));

/**
 * The repositories this person may learn from. Only the owner of this CAD sees the connected account.
 * Everyone else gets the public repositories of a username.
 */
export async function reposFor(userId: string, username?: string): Promise<Repo[]> {
  if (username) return publicRepos(username);
  if (await isOwner(userId)) return ownRepos();
  throw new GitHubError("Enter a GitHub username.");
}

export async function startLearning(userId: string, names: string[], username?: string, model?: (r: Request) => Promise<Reply>): Promise<{ finished: Promise<void> }> {
  // The names come from the browser. Only those also in the list this person may read are used.
  const allowed = new Map((await reposFor(userId, username)).map((r) => [r.fullName, r]));
  const repos = [...new Set(names)].flatMap((n) => allowed.get(n) ?? []);
  if (!repos.length) throw new GitHubError("Choose at least one repository.");
  if (repos.length > MAX_REPOS) throw new GitHubError(`Choose up to ${MAX_REPOS} repositories.`);
  await allow("learnings", userId).catch((error) => { throw error instanceof LimitError ? new GitHubError(error.message) : error; });
  const learning = await one<{ id: string }>("INSERT INTO learnings (user_id, repos) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING id", [userId, JSON.stringify(repos.map((r) => r.fullName))]);
  if (!learning) throw new GitHubError("CAD is already reading your work. Wait until it is done.");
  await audit(userId, "learning_started", repos.map((r) => r.fullName).join(", "));
  return { finished: whileAwake(learn(userId, learning.id, repos, model)) };
}

async function learn(userId: string, id: string, repos: Repo[], model?: (r: Request) => Promise<Reply>): Promise<void> {
  const step = (text: string) => query("UPDATE learnings SET step = $2 WHERE id = $1", [id, text]);
  const notes: string[] = [];
  const end = (status: string, found: number) => query("UPDATE learnings SET status = $2, step = '', notes = $3, found = $4, finished_at = now() WHERE id = $1", [id, status, JSON.stringify(notes), found]);
  try {
    const sources: Source[] = [], written: Document[] = [];
    for (const [i, repo] of repos.entries()) {
      await step(`Reading ${repo.fullName.split("/")[1]}, ${i + 1} of ${repos.length}`);
      try {
        const s: Source = { ...(await snapshot(repo)), text: new Map() };
        const code = worthReading(s), docs = documents(s);
        await Promise.all([...code, ...docs].map(async (path) => {
          const text = await readFile(s, path);
          if (docs.includes(path)) written.push({ source: { repo: s.repo, sha: s.sha }, path, text }); else s.text.set(path, text);
        }));
        sources.push(s);
      } catch (error) {
        if (!(error instanceof GitHubError)) console.error("could not read repository", error);
        notes.push(`Could not read ${repo.fullName}. ${error instanceof GitHubError ? error.message : ""}`.trim());
      }
    }
    if (!sources.length) return void (await end("failed", 0));

    await step("Comparing your repositories");
    const found: Found[] = habits(sources);
    let readDocuments = false;
    if (written.length) {
      await step(`Reading what you wrote in ${written.length} ${written.length === 1 ? "document" : "documents"}`);
      try {
        const { found: more, reply } = await writtenRules(written, model);
        readDocuments = true;
        found.push(...more);
        if (reply) await query("INSERT INTO usage_records (user_id, provider, model, job, input_tokens, output_tokens) VALUES ($1, $2, $3, 'plan', $4, $5)", [userId, reply.provider, reply.model, reply.usage.input, reply.usage.output]);
      } catch (error) {
        console.error("could not read documents", error);
        notes.push("Could not read your written documents. The rules from your code are saved. Learn again to retry.");
      }
    }
    await end("done", await save(userId, found, repos.map((r) => r.fullName), readDocuments));
  } catch (error) {
    console.error("learning failed", id, error);
    notes.push("Something went wrong inside CAD.");
    await end("failed", 0);
  }
}

/** Learns from text documents in the connected Box account. That account belongs to the owner of this CAD, so nobody else may. */
export async function startBoxLearning(userId: string, ids: string[], model?: (r: Request) => Promise<Reply>): Promise<{ finished: Promise<void> }> {
  if (!(await isOwner(userId))) throw new BoxError("Only the owner of this CAD can use its Box account.");
  const chosen = [...new Set(ids)];
  if (!chosen.length) throw new BoxError("Choose at least one document.");
  if (chosen.length > MAX_DOCUMENTS) throw new BoxError(`Choose up to ${MAX_DOCUMENTS} documents.`);
  const learning = await one<{ id: string }>("INSERT INTO learnings (user_id, repos, source) VALUES ($1, $2, 'box') ON CONFLICT DO NOTHING RETURNING id", [userId, JSON.stringify(chosen)]);
  if (!learning) throw new BoxError("CAD is already reading your work. Wait until it is done.");
  await audit(userId, "learning_started", `Box: ${chosen.length} documents`);
  return { finished: whileAwake(learnFromBox(userId, learning.id, chosen, model)) };
}

async function learnFromBox(userId: string, id: string, ids: string[], model?: (r: Request) => Promise<Reply>): Promise<void> {
  const notes: string[] = [];
  const end = (status: string, found: number) => query("UPDATE learnings SET status = $2, step = '', notes = $3, found = $4, finished_at = now() WHERE id = $1", [id, status, JSON.stringify(notes), found]);
  try {
    await query("UPDATE learnings SET step = $2 WHERE id = $1", [id, `Reading ${ids.length} ${ids.length === 1 ? "document" : "documents"} from Box`]);
    const documents = (await Promise.all(ids.map(async (file): Promise<Document[]> => {
      try {
        const { name, text } = await readBoxFile(file);
        return [{ source: { repo: `box/${file}`, sha: "" }, path: name, text, link: boxFileUrl(file) }];
      } catch (error) {
        if (!(error instanceof BoxError)) console.error("could not read a Box document", error);
        notes.push(`Could not read one document. ${error instanceof BoxError ? error.message : ""}`.trim());
        return [];
      }
    }))).flat();
    if (!documents.length) return void (await end("failed", 0));
    const { found, reply } = await writtenRules(documents, model);
    if (reply) await query("INSERT INTO usage_records (user_id, provider, model, job, input_tokens, output_tokens) VALUES ($1, $2, $3, 'plan', $4, $5)", [userId, reply.provider, reply.model, reply.usage.input, reply.usage.output]);
    await end("done", await save(userId, found, documents.map((d) => d.source.repo), true, false));
  } catch (error) {
    console.error("learning from Box failed", id, error);
    notes.push("CAD could not work out rules from these documents. Try again.");
    await end("failed", 0);
  }
}

/** Refreshes what CAD worked out itself. It never touches a rule the person wrote, corrected, kept or removed. */
async function save(userId: string, found: Found[], repos: string[], readDocuments: boolean, countedHabits = true): Promise<number> {
  return transaction(async (tx) => {
    if (countedHabits) await tx.query("DELETE FROM rules WHERE user_id = $1 AND kind IN ('observed','inferred') AND signal LIKE 'habit:%'", [userId]);
    if (readDocuments) for (const repo of repos) await tx.query("DELETE FROM rules WHERE user_id = $1 AND kind IN ('observed','inferred') AND starts_with(signal, $2)", [userId, `written:${repo}:`]);
    let saved = 0;
    for (const f of found) {
      const { rows } = await tx.query(
        `INSERT INTO rules (user_id, category, kind, statement, confidence, evidence, signal)
         SELECT $1::uuid, $2, $3, $4, $5::real, $6::jsonb, $7 WHERE NOT EXISTS (SELECT 1 FROM dismissed_signals WHERE user_id = $1::uuid AND signal = $7)
         ON CONFLICT (user_id, signal) DO NOTHING RETURNING id`,
        [userId, f.category, f.kind, f.statement, f.confidence, JSON.stringify(f.evidence), f.signal]);
      saved += rows.length;
    }
    return saved;
  });
}
