const WORDS: Record<string, [string, string]> = {
  queued: ["Waiting", "bg-edge"], running: ["Working", "bg-mat-text"], done: ["Done", "bg-mat-text"], passed: ["Passed", "bg-mat-text"], failed: ["Failed", "bg-bad"], stopped: ["Stopped", "bg-edge"],
  todo: ["To do", "bg-edge"], doing: ["In progress", "bg-mat-text"],
};
export function RunStatus({ status }: { status: string }) {
  const [word, dot] = WORDS[status] ?? [status, "bg-edge"];
  return <span className="inline-flex shrink-0 items-center gap-2 text-sm text-soft"><span className={`size-2 rounded-full ${dot} ${status === "running" || status === "doing" ? "beat" : ""}`} />{word}</span>;
}
