import type { Category, Evidence } from "../rules";
import { commitUrl, fileUrl, type Snapshot } from "./github";

/** A repository, with the text of the few files that were read. */
export type Source = Snapshot & { text: Map<string, string> };
export type Found = { signal: string; category: Category; statement: string; confidence: number; kind: "observed" | "inferred"; evidence: Evidence[] };

type Answer = { value: string; evidence: Evidence };
/** Asks one question of one repository. No answer means the question does not apply to it. */
type Question = { id: string; category: Category; ask: (s: Source) => Answer | undefined; say: Record<string, string> };

const name = (s: Source) => s.repo.split("/")[1]!;
const at = (s: Source, path: string, value: string, line?: number): Answer => ({ value, evidence: { label: `${name(s)}, ${path}${line ? `, line ${line}` : ""}`, url: fileUrl(s, path, line) } });
const depth = (path: string) => path.split("/").length;
const nearest = (s: Source, test: RegExp) => s.files.filter((f) => test.test(f.path)).sort((a, b) => depth(a.path) - depth(b.path))[0]?.path;

const MANIFEST = /(^|\/)package\.json$/;
export const SOURCE = /\.(tsx?|jsx?|mjs)$/;
const NOT_SOURCE = /(\.d\.ts|\.min\.js|\.config\.\w+|\.test\.\w+|\.spec\.\w+)$/;

/** The files worth reading in full: few, small, and never anything that could hold a secret. */
export function worthReading(s: Snapshot): string[] {
  const small = s.files.filter((f) => f.size > 0 && f.size < 60_000).sort((a, b) => depth(a.path) - depth(b.path));
  const pick = (test: RegExp, n: number) => small.filter((f) => test.test(f.path)).slice(0, n).map((f) => f.path);
  const code = small.filter((f) => SOURCE.test(f.path) && !NOT_SOURCE.test(f.path) && f.size > 1500).sort((a, b) => a.size - b.size);
  // The middle of the range: real files, neither stubs nor giants.
  const middle = code.slice(Math.floor(code.length / 2), Math.floor(code.length / 2) + 4).map((f) => f.path);
  return [...new Set([...pick(MANIFEST, 4), ...pick(/(^|\/)tsconfig\.json$/, 1), ...pick(/(^|\/)app\/layout\.(tsx|jsx|js)$/, 1), ...middle])];
}

function packages(s: Source): { path: string; deps: Record<string, string>; text: string }[] {
  return [...s.text].filter(([path]) => MANIFEST.test(path)).flatMap(([path, text]) => {
    try {
      const json = JSON.parse(text) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
      return [{ path, text, deps: { ...json.dependencies, ...json.devDependencies } }];
    } catch { return []; }
  });
}
/** Which of several packages a repository uses. "none" counts against the pattern, and is never a rule itself. */
const uses = (choices: Record<string, RegExp>, applies: (all: string[]) => boolean = () => true) => (s: Source): Answer | undefined => {
  const found = packages(s);
  if (!found.length || !applies(found.flatMap((p) => Object.keys(p.deps)))) return;
  for (const [value, test] of Object.entries(choices)) {
    for (const p of found) {
      const dep = Object.keys(p.deps).find((d) => test.test(d));
      if (dep) return at(s, p.path, value, p.text.split("\n").findIndex((l) => l.includes(`"${dep}"`)) + 1);
    }
  }
  return at(s, found[0]!.path, "none");
};
const web = (deps: string[]) => deps.some((d) => /^(next|react|vue|svelte|astro)$/.test(d));

/** The commonest value, if it clearly leads. */
function leader(values: string[], least: number, share: number): string | undefined {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  const [top] = [...counts].sort((a, b) => b[1] - a[1]);
  return top && values.length >= least && top[1] / values.length >= share ? top[0] : undefined;
}
const samples = (s: Source) => [...s.text].filter(([path]) => SOURCE.test(path) && !NOT_SOURCE.test(path));
/** Lets each sampled line vote, and links to a file that shows the result. */
const style = (vote: (line: string) => string | undefined) => (s: Source): Answer | undefined => {
  const files = samples(s).map(([path, text]) => ({ path, votes: text.split("\n").map(vote).filter((v) => v !== undefined) }));
  const value = leader(files.flatMap((f) => f.votes), 25, 0.8);
  const shows = value && files.sort((a, b) => b.votes.filter((v) => v === value).length - a.votes.filter((v) => v === value).length)[0];
  return shows ? at(s, shows.path, value) : undefined;
};

const RESERVED = /^(page|layout|route|loading|error|not-found|template|default|index|main|app|global-error|opengraph-image|icon|middleware|proxy|_app|_document)$/i;
const CONVENTIONAL = /^(feat|fix|docs|style|refactor|perf|test|chore|build|ci|polish|revert)(\([^)]*\))?!?:/;

export const QUESTIONS: Question[] = [
  {
    id: "language", category: "technical",
    ask: (s) => {
      const code = s.files.filter((f) => SOURCE.test(f.path) && !NOT_SOURCE.test(f.path));
      const value = leader(code.map((f) => (/\.tsx?$/.test(f.path) ? "typescript" : "javascript")), 5, 0.7);
      const shown = value && code.filter((f) => /\.tsx?$/.test(f.path) === (value === "typescript")).sort((a, b) => b.size - a.size)[0];
      return shown ? at(s, shown.path, value) : undefined;
    },
    say: { typescript: "Write web and server code in TypeScript.", javascript: "Write web and server code in plain JavaScript." },
  },
  { id: "framework", category: "technical", ask: uses({ next: /^next$/, astro: /^astro$/, svelte: /^@sveltejs\/kit$/, vite: /^vite$/ }), say: { next: "Build web apps with Next.js.", astro: "Build web apps with Astro.", svelte: "Build web apps with SvelteKit.", vite: "Build web apps with Vite." } },
  { id: "styling", category: "technical", ask: uses({ tailwind: /^(tailwindcss|@tailwindcss\/.+)$/, styled: /^styled-components$/, sass: /^sass$/ }, web), say: { tailwind: "Style interfaces with Tailwind CSS.", styled: "Style interfaces with styled-components.", sass: "Style interfaces with Sass." } },
  { id: "motion", category: "design", ask: uses({ motion: /^(motion|framer-motion)$/, gsap: /^gsap$/ }, web), say: { motion: "Animate interfaces with Motion.", gsap: "Animate interfaces with GSAP." } },
  { id: "icons", category: "design", ask: uses({ lucide: /^lucide-(react|static)$|^lucide$/, phosphor: /^@phosphor-icons\//, heroicons: /^@heroicons\//, tabler: /^@tabler\/icons/ }, web), say: { lucide: "Use Lucide icons.", phosphor: "Use Phosphor icons.", heroicons: "Use Heroicons.", tabler: "Use Tabler icons." } },
  { id: "validation", category: "technical", ask: uses({ zod: /^zod$/, valibot: /^valibot$/ }), say: { zod: "Check input with Zod.", valibot: "Check input with Valibot." } },
  { id: "tests", category: "code", ask: uses({ vitest: /^vitest$/, jest: /^jest$/ }), say: { vitest: "Write tests with Vitest.", jest: "Write tests with Jest." } },
  { id: "database", category: "technical", ask: uses({ postgres: /^(pg|postgres|@neondatabase\/serverless|@vercel\/postgres)$/, supabase: /^@supabase\//, mongo: /^(mongodb|mongoose)$/, sqlite: /^(better-sqlite3|@libsql\/client)$/ }), say: { postgres: "Store data in Postgres.", supabase: "Store data in Supabase.", mongo: "Store data in MongoDB.", sqlite: "Store data in SQLite." } },
  { id: "chain", category: "technical", ask: uses({ viem: /^viem$/, ethers: /^ethers$/ }, (d) => d.some((x) => /^(viem|ethers|wagmi)$/.test(x))), say: { viem: "Talk to EVM chains with viem.", ethers: "Talk to EVM chains with ethers." } },
  {
    id: "packages", category: "technical",
    ask: (s) => {
      if (!nearest(s, MANIFEST)) return;
      for (const [value, test] of Object.entries({ npm: /(^|\/)package-lock\.json$/, pnpm: /(^|\/)pnpm-lock\.yaml$/, yarn: /(^|\/)yarn\.lock$/, bun: /(^|\/)bun\.lockb?$/ })) {
        const path = nearest(s, test);
        if (path) return at(s, path, value);
      }
      return undefined;
    },
    say: { npm: "Install packages with npm.", pnpm: "Install packages with pnpm.", yarn: "Install packages with Yarn.", bun: "Install packages with Bun." },
  },
  {
    id: "hosting", category: "technical",
    ask: (s) => {
      for (const [value, test] of Object.entries({ vercel: /(^|\/)vercel\.json$/, fly: /(^|\/)fly\.toml$/, netlify: /(^|\/)netlify\.toml$/ })) {
        const path = nearest(s, test);
        if (path) return at(s, path, value);
      }
      const app = nearest(s, MANIFEST);
      return app ? at(s, app, "none") : undefined;
    },
    say: { vercel: "Host web apps on Vercel.", fly: "Host web apps on Fly.io.", netlify: "Host web apps on Netlify." },
  },
  {
    id: "strict", category: "code",
    ask: (s) => {
      const file = [...s.text].find(([path]) => /tsconfig\.json$/.test(path));
      if (!file) return;
      const line = file[1].split("\n").findIndex((l) => /"strict"\s*:\s*true/.test(l)) + 1;
      return at(s, file[0], line ? "on" : "none", line || undefined);
    },
    say: { on: "Keep TypeScript strict mode on." },
  },
  {
    id: "component-files", category: "code",
    ask: (s) => {
      const files = s.files.filter((f) => /\.(tsx|jsx)$/.test(f.path)).map((f) => ({ path: f.path, base: f.path.split("/").pop()!.replace(/\.\w+$/, "") })).filter((f) => !RESERVED.test(f.base));
      const kind = (b: string) => (/^[A-Z][A-Za-z0-9]*$/.test(b) ? "pascal" : /^[a-z0-9]+(-[a-z0-9]+)+$/.test(b) ? "kebab" : /^[a-z]+[A-Z]/.test(b) ? "camel" : undefined);
      const value = leader(files.map((f) => kind(f.base)).filter((v) => v !== undefined), 3, 0.75);
      const shown = value && files.find((f) => kind(f.base) === value);
      return shown ? at(s, shown.path, value) : undefined;
    },
    say: { pascal: "Name component files in PascalCase, like UserCard.tsx.", kebab: "Name component files in kebab-case, like user-card.tsx.", camel: "Name component files in camelCase, like userCard.tsx." },
  },
  { id: "semicolons", category: "code", ask: style((l) => (/^\s*(import|const|let|return|export \* )\b.*[^{(\[,;=>|&?:]$/.test(l) ? "no" : /^\s*(import|const|let|return)\b.*;$/.test(l) ? "yes" : undefined)), say: { yes: "End statements with semicolons.", no: "Leave out semicolons." } },
  { id: "quotes", category: "code", ask: style((l) => (/^\s*(import|export)\b.*from\s+"/.test(l) || /(=|\(|,)\s*"[^"']*"/.test(l) ? "double" : /^\s*(import|export)\b.*from\s+'/.test(l) || /(=|\(|,)\s*'[^"']*'/.test(l) ? "single" : undefined)), say: { double: "Use double quotes in code.", single: "Use single quotes in code." } },
  { id: "indent", category: "code", ask: style((l) => (/^\t+\S/.test(l) ? "tabs" : /^ {2}\S/.test(l) ? "two" : undefined)), say: { tabs: "Indent code with tabs.", two: "Indent code with two spaces." } },
  {
    id: "commits", category: "method",
    ask: (s) => {
      const kind = (t: string) => (CONVENTIONAL.test(t) ? "conventional" : "sentence");
      const value = leader(s.commits.map((c) => kind(c.title)), 6, 0.7);
      const shown = value && s.commits.find((c) => kind(c.title) === value);
      return shown ? { value, evidence: { label: `${name(s)}, commit "${shown.title.slice(0, 70)}"`, url: commitUrl(s, shown.sha) } } : undefined;
    },
    say: { conventional: "Start commit messages with a type, like feat: or fix:.", sentence: "Write commit messages as plain sentences, with no type prefix." },
  },
  {
    id: "docs", category: "docs",
    ask: (s) => {
      const path = nearest(s, /(^|\/)docs\/[^/]+\.md$/i), any = nearest(s, /(^|\/)readme\.md$/i) ?? s.files[0]?.path;
      return path ? at(s, path, "folder") : any ? at(s, any, "none") : undefined;
    },
    say: { folder: "Keep written documents in a docs folder in the repository." },
  },
  {
    id: "agents", category: "docs",
    ask: (s) => {
      const path = nearest(s, /(^|\/)AGENTS\.md$/), any = nearest(s, /(^|\/)readme\.md$/i) ?? s.files[0]?.path;
      return path ? at(s, path, "yes") : any ? at(s, any, "none") : undefined;
    },
    say: { yes: "Give each repository an AGENTS.md that tells coding agents how to work in it." },
  },
];

const LEAST_REPOS = 2;
const LEAST_SHARE = 0.6;

/** A habit is a pattern that at least two repositories show and most of the ones it applies to agree on. */
export function habits(sources: Source[]): Found[] {
  return QUESTIONS.flatMap((q) => {
    const answers = sources.map(q.ask).filter((a) => a !== undefined);
    return Object.entries(q.say).flatMap(([value, statement]): Found[] => {
      const agree = answers.filter((a) => a.value === value);
      const share = agree.length / answers.length;
      if (agree.length < LEAST_REPOS || share < LEAST_SHARE) return [];
      return [{
        signal: `habit:${q.id}`, category: q.category, statement, kind: "observed",
        // One more answer against is assumed, so two repositories never look like certainty.
        confidence: Number((agree.length / (answers.length + 1)).toFixed(2)),
        evidence: [{ label: `Seen in ${agree.length} of the ${answers.length} repositories it applies to` }, ...agree.slice(0, 6).map((a) => a.evidence)],
      }];
    });
  });
}
