import { query } from "../db";
import { smaller } from "../pictures";
import { fileUrl, GitHubError, githubReady, isPublic, ownRepos, publicRepos, readBytes, readFile, snapshot, type Repo, type Snapshot } from "./github";
import { isOwner } from "./learn";

/**
 * The person's own projects, open while CAD builds. It sees only repositories the person chose for learning,
 * and checks again that they may still read them.
 */
export class PastWorkError extends Error {}
export type Piece = { repo: string; path: string; url: string };

const TEXT = /\.(tsx?|jsx?|mjs|css|scss|html|svg|md|mdx|json|toml|ya?ml|py|rs|go|sol|move|vue|svelte|astro|sql|sh)$/i;
const NEVER = /(^|\/)(\.env[^/]*|[^/]*(secret|credential|private[-_]?key)[^/]*|id_rsa[^/]*|package-lock\.json|[^/]*\.lock)$|\.(pem|key)$/i;
const PICTURE = /\.(png|jpe?g|webp)$/i;
/** Pictures of whole pages say most, then the art, then the rest. */
const SHOWS = [/(screenshot|screens?|shots?|preview)[^/]*\/[^/]*(landing|home|desktop|hero)/i, /(landing|home|hero|og)[^/]*\.\w+$/i, /(screenshots?|shots?|screens?|images)\//i];
const pictures = (s: Snapshot) => s.files.filter((f) => PICTURE.test(f.path) && !/icon|favicon|avatar|logo/i.test(f.path) && f.size > 8_000 && f.size < 6_000_000)
  .map((f) => ({ path: f.path, at: SHOWS.findIndex((t) => t.test(f.path)), phone: /phone|mobile|tall|small/i.test(f.path) })).sort((a, b) => (a.at < 0 ? 9 : a.at) - (b.at < 0 ? 9 : b.at) || Number(a.phone) - Number(b.phone)).map((f) => f.path);
const MAX_FILE = 200_000, PAGE = 24_000;

/** What tells most about how somebody builds comes first: their written design, then styles, drawings, the front page and the parts it is made of. */
const TELLING = [
  /(^|\/)(DESIGN|BRAND|STYLE\w*|PRODUCT|SKILL|BRAIN|AGENTS|CLAUDE)\.md$|(^|\/)(design|brand|principles|design-knowledge)[^.]*\.md$/i,
  /(^|\/)(globals?|index|tokens|base|landing|app|components|styles?)\.(css|scss)$/i,
  /(^|\/)[^/]*(scene|mascot|hero|art|brand|logo|illustration|motion)[^/]*\.(tsx?|jsx?|py|svg|css)$/i,
  /(^|\/)[^/]*(landing|home|shell|layout|nav|tour|dashboard|overview)[^/]*\.(tsx?|jsx?|html)$/i,
  /(^|\/)(app|pages|src)\/(page|index|main|App)\.(tsx?|jsx?)$/,
  /(^|\/)README\.md$/i,
];
const rank = (path: string) => { const i = TELLING.findIndex((t) => t.test(path)); return i < 0 ? TELLING.length : i; };
const readable = (s: Snapshot) => s.files.filter((f) => TEXT.test(f.path) && !NEVER.test(f.path) && f.size < MAX_FILE);

const kept = new WeakMap<object, { repos?: Promise<Repo[]>; open: Map<string, Promise<Snapshot>>; read: Map<string, Piece>; seen: Map<string, string> }>();
const memory = (run: object) => kept.get(run) ?? kept.set(run, { open: new Map(), read: new Map(), seen: new Map() }).get(run)!;
/** Pictures of the person's own work that CAD looked at in this run. */
export const seenPictures = (run: object) => [...memory(run).seen.values()];

async function chosen(userId: string): Promise<Repo[]> {
  const rows = await query<{ repos: string[] }>("SELECT repos FROM learnings WHERE user_id = $1 AND source = 'github' AND status = 'done' ORDER BY created_at DESC LIMIT 1", [userId]);
  const names = rows[0]?.repos ?? [];
  if (!names.length || !githubReady()) return [];
  if (await isOwner(userId)) return (await ownRepos()).filter((r) => names.includes(r.fullName));
  const open = (await Promise.all([...new Set(names.map((n) => n.split("/")[0]!))].map((name) => publicRepos(name)))).flat().filter((r) => names.includes(r.fullName));
  const still = await Promise.all(open.map((r) => isPublic(r.fullName).catch(() => false)));
  return open.filter((_, i) => still[i]);
}

export async function pastWork(userId: string, run: object, ask: { project?: string; path?: string; from_line?: number }, see?: (jpeg: string, name: string) => Promise<string>) {
  const m = memory(run);
  try {
    const repos = await (m.repos ??= chosen(userId));
    if (!repos.length) throw new PastWorkError("This person has not shown CAD any projects yet. Follow their rules alone.");
    const visit = (r: Repo) => m.open.get(r.fullName) ?? m.open.set(r.fullName, snapshot(r)).get(r.fullName)!;
    if (!ask.project) {
      const newest = [...repos].sort((a, b) => b.pushedAt.localeCompare(a.pushedAt)).slice(0, 12);
      return { past_work: await Promise.all(newest.map(async (r) => {
        const s = await visit(r).catch(() => undefined);
        return { project: r.fullName, last_worked_on: r.pushedAt.slice(0, 10), language: r.language, ...(see && s ? { pictures: pictures(s).slice(0, 6) } : {}), telling_files: s ? telling(s).slice(0, 10) : [] };
      })) };
    }
    const wanted = ask.project.toLowerCase();
    const repo = repos.find((r) => r.fullName.toLowerCase() === wanted) ?? repos.find((r) => r.fullName.split("/")[1]!.toLowerCase() === wanted);
    if (!repo) throw new PastWorkError(`There is no such project. Projects: ${repos.map((r) => r.fullName).join(", ")}`);
    const s = await visit(repo);
    if (!ask.path) return { past_work: { project: repo.fullName, ...(see ? { pictures: pictures(s).slice(0, 24) } : {}), telling_files: telling(s).slice(0, 40), other_files: readable(s).filter((f) => rank(f.path) === TELLING.length).slice(0, 160).map((f) => f.path), latest_commits: s.commits.slice(0, 12).map((c) => c.title) } };
    if (PICTURE.test(ask.path) && see) {
      if (!pictures(s).includes(ask.path)) throw new PastWorkError(`There is no such picture. Try: ${pictures(s).slice(0, 12).join(", ") || "another project"}`);
      const jpeg = await smaller(await readBytes(s, ask.path)), name = `${repo.fullName}:${ask.path}`;
      m.seen.set(name.toLowerCase(), jpeg);
      m.read.set(name.toLowerCase(), { repo: repo.fullName, path: ask.path, url: fileUrl(s, ask.path) });
      return { past_work: { project: repo.fullName, path: ask.path, what_it_shows: await see(jpeg, name) } };
    }
    if (!readable(s).some((f) => f.path === ask.path)) throw new PastWorkError(`There is no such file that can be read. Try: ${telling(s).slice(0, 30).map((f) => f.path).join(", ")}`);
    const lines = (await readFile(s, ask.path)).split("\n"), from = ask.from_line ?? 1;
    const text = lines.slice(from - 1).join("\n");
    const shown = text.length > PAGE ? text.slice(0, text.lastIndexOf("\n", PAGE) > 0 ? text.lastIndexOf("\n", PAGE) : PAGE) : text;
    m.read.set(`${repo.fullName}:${ask.path}`.toLowerCase(), { repo: repo.fullName, path: ask.path, url: fileUrl(s, ask.path) });
    const next = from + shown.split("\n").length;
    return { past_work: { project: repo.fullName, path: ask.path, lines: lines.length, ...(shown.length < text.length ? { continues_at_line: next } : {}), content: shown } };
  } catch (error) {
    if (error instanceof GitHubError) throw new PastWorkError(error.message);
    throw error;
  }
}
const telling = (s: Snapshot) => readable(s).filter((f) => rank(f.path) < TELLING.length).sort((a, b) => rank(a.path) - rank(b.path) || a.path.split("/").length - b.path.split("/").length || b.size - a.size).map((f) => ({ path: f.path, size: f.size }));

/** Only a file CAD really opened in this run can stand as a model for a new one. */
export function modelFor(run: object, name: string): Piece | undefined {
  const [project = "", ...rest] = name.split(":");
  const path = rest.join(":").trim().toLowerCase(), read = [...memory(run).read.values()];
  return read.find((p) => p.path.toLowerCase() === path && [p.repo, p.repo.split("/")[1]!].some((n) => n.toLowerCase() === project.trim().toLowerCase()));
}

/** CAD keeps rules and links, not the person's code. What it read while building is dropped once the run is over. */
export const forgetPastWork = (userId: string) =>
  query(`UPDATE messages SET content = '{"past_work":"Read during the build. Not kept."}' WHERE role = 'tool' AND starts_with(content, '{"past_work":') AND run_id IN (SELECT id FROM runs WHERE user_id = $1 AND status <> 'running')`, [userId]);
