import { z } from "zod";

/**
 * Reads GitHub. This is the only code that talks to GitHub, and it can only send GET requests,
 * although the connected account may be allowed to do more.
 */
export class GitHubError extends Error {}

export type Repo = { fullName: string; branch: string; private: boolean; language: string | null; pushedAt: string };
export type Snapshot = { repo: string; sha: string; files: { path: string; size: number }[]; /** Written skills, wherever they are kept, also in a folder of an agent. */ skills: { path: string; size: number }[]; commits: { sha: string; title: string }[] };

const base = () => process.env.CAD_GITHUB_URL?.replace(/\/$/, "");
export const githubReady = () => Boolean(base());

async function get(path: string, raw = false): Promise<Response> {
  if (!base()) throw new GitHubError("GitHub is not connected yet.");
  const response = await fetch(base() + path, {
    method: "GET",
    signal: AbortSignal.timeout(30_000),
    headers: { accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json", "user-agent": "cad" },
  }).catch(() => { throw new GitHubError("GitHub could not be reached. Try again in a minute."); });
  if (response.ok) return response;
  if (response.status === 404) throw new GitHubError("GitHub has nothing by that name.");
  if (response.status === 403 || response.status === 429) throw new GitHubError("GitHub refused, or the hourly limit is used up. Try again later.");
  throw new GitHubError(`GitHub answered with error ${response.status}.`);
}

const repoList = z.array(z.object({
  full_name: z.string(), default_branch: z.string(), private: z.boolean(), fork: z.boolean(), archived: z.boolean(), size: z.number(), language: z.string().nullable(), pushed_at: z.string().nullable(),
}));
const list = async (path: string): Promise<Repo[]> =>
  repoList.parse(await (await get(path)).json()).filter((r) => !r.fork && !r.archived && r.size > 0)
    .map((r) => ({ fullName: r.full_name, branch: r.default_branch, private: r.private, language: r.language, pushedAt: r.pushed_at ?? "" }));

export const USERNAME = /^[a-z\d](?:[a-z\d-]{0,38})$/i;
export const ownRepos = () => list("/user/repos?affiliation=owner&sort=pushed&per_page=100");
export async function publicRepos(username: string): Promise<Repo[]> {
  if (!USERNAME.test(username)) throw new GitHubError("That is not a GitHub username.");
  return (await list(`/users/${username}/repos?type=owner&sort=pushed&per_page=100`)).filter((r) => !r.private);
}

/** False unless GitHub says so plainly. */
export const isPublic = async (repo: string) => z.object({ private: z.boolean() }).parse(await (await get(`/repos/${repo}`)).json()).private === false;

/** Files other people wrote, or a machine made, say nothing about the person. */
const NOT_THEIRS = /(^|\/)(node_modules|vendor|third_party|\.claude|\.cursor|\.agents|dist|build|out|\.next|coverage|fixtures?|__generated__|generated|lib\/(openzeppelin|forge-std)[^/]*)\//;

/** The folders of agents are left out above, but the skills in them are how the person wants agents to work. */
const SKILL = /(^|\/)skills\/[^/]+\/(.+\/)?[^/]+\.md$/i, FOREIGN = /(^|\/)(node_modules|vendor|third_party)\//;

export async function snapshot(repo: Repo): Promise<Snapshot> {
  const author = repo.fullName.split("/")[0]!;
  const log = z.array(z.object({ sha: z.string(), commit: z.object({ message: z.string() }), parents: z.array(z.unknown()) }));
  const read = async (query: string) => log.parse(await (await get(`/repos/${repo.fullName}/commits?sha=${encodeURIComponent(repo.branch)}&${query}`)).json());
  const [head, commits] = await Promise.all([read("per_page=1"), read(`author=${author}&per_page=60`)]);
  const sha = head[0]!.sha;
  const tree = z.object({ tree: z.array(z.object({ path: z.string(), type: z.string(), size: z.number().optional() })) })
    .parse(await (await get(`/repos/${repo.fullName}/git/trees/${sha}?recursive=1`)).json());
  return {
    repo: repo.fullName, sha,
    files: tree.tree.filter((f) => f.type === "blob" && !NOT_THEIRS.test(f.path)).map((f) => ({ path: f.path, size: f.size ?? 0 })),
    skills: tree.tree.filter((f) => f.type === "blob" && SKILL.test(f.path) && !FOREIGN.test(f.path)).map((f) => ({ path: f.path, size: f.size ?? 0 })),
    commits: commits.filter((c) => c.parents.length < 2).map((c) => ({ sha: c.sha, title: c.commit.message.split("\n")[0]! })),
  };
}

export async function readFile(s: Snapshot, path: string): Promise<string> {
  return (await get(`/repos/${s.repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}?ref=${s.sha}`, true)).text();
}

export async function readBytes(s: Snapshot, path: string): Promise<Buffer> {
  return Buffer.from(await (await get(`/repos/${s.repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}?ref=${s.sha}`, true)).arrayBuffer());
}

export const fileUrl = (s: Pick<Snapshot, "repo" | "sha">, path: string, line?: number) =>
  `https://github.com/${s.repo}/blob/${s.sha}/${path.split("/").map(encodeURIComponent).join("/")}${line ? `#L${line}` : ""}`;
export const commitUrl = (s: Pick<Snapshot, "repo">, sha: string) => `https://github.com/${s.repo}/commit/${sha}`;
