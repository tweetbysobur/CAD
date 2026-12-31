export type Part = { type: "text"; text: string } | { type: "tool"; id: string; label: string; state: "running" | "ok" | "failed"; problem?: string; detail?: string };
export type Turn = { id: string; instruction: string; status: string; error: string | null; rules: { id: string; statement: string }[]; parts: Part[]; /** Addresses of pictures the person sent along. */ pictures?: string[] };
export type RunEvent = { type: string; data: any };

/** Adds one event to a turn. The page and the server share it, so a reload shows the same thing. */
export function apply(turn: Turn, event: RunEvent): Turn {
  const { type, data } = event;
  const parts = [...turn.parts];
  if (type === "rules") return { ...turn, rules: data };
  if (type === "end") return { ...turn, status: data.status, error: data.error };
  if (type === "text") {
    const last = parts.at(-1);
    if (last?.type === "text") parts[parts.length - 1] = { type: "text", text: last.text + data.text };
    else parts.push({ type: "text", text: data.text });
  } else if (type === "retry") {
    // The model starts this part over, so its half sentence goes.
    if (parts.at(-1)?.type === "text") parts.pop();
  } else if (type === "tool_start") {
    parts.push({ type: "tool", id: data.id, label: data.label, state: "running" });
  } else if (type === "tool_end") {
    const end: Part = { type: "tool", id: data.id, label: data.label, state: data.ok ? "ok" : "failed", problem: data.problem, detail: data.detail };
    const at = parts.findIndex((p) => p.type === "tool" && p.id === data.id);
    if (at < 0) parts.push(end); else parts[at] = end;
  }
  return { ...turn, parts };
}
