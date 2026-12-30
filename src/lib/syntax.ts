import { parseSync } from "oxc-parser";

/** Says what is wrong with a file and where, before it is saved. Files it cannot judge pass. */
export function syntaxProblem(path: string, text: string): string | undefined {
  const at = (offset: number) => `line ${text.slice(0, offset).split("\n").length}`;
  if (/\.(ts|tsx|js|jsx|mjs|cjs|mts|cts)$/.test(path)) {
    const error = parseSync(path, text).errors.find((e) => e.severity === "Error");
    if (!error) return;
    const start = error.labels[0]?.start ?? 0;
    return `${error.message}, ${at(start)}: ${text.split("\n")[text.slice(0, start).split("\n").length - 1]?.trim().slice(0, 160)}`;
  }
  // tsconfig files may hold comments, so they are not plain JSON.
  if (/\.json$/.test(path) && !/tsconfig[^/]*\.json$/.test(path)) {
    try { JSON.parse(text); } catch (error) { return (error as Error).message; }
  }
  return;
}
