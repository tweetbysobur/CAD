import { beforeAll, describe, expect, it } from "vitest";
import { resumeRuns, startRun } from "@/lib/agent/run";
import { register, type User } from "@/lib/auth";
import { one, query } from "@/lib/db";
import type { Reply, Request } from "@/lib/model/gateway";
import { transcript } from "@/lib/transcript";

const reply = (r: Partial<Reply>): Reply => ({ text: "", toolCalls: [], provider: "t", model: "t", usage: { input: 1, output: 1 }, cutOff: false, ...r });
let ada: User;
beforeAll(async () => { ada = await register({ name: "a", email: "a@example.com", password: "a long password", code: "" }); });

/** A run as a crash leaves it: open, with a tool that was asked for and never answered. */
async function cutShort(turns = 1) {
  const run = await startRun(ada.id, "Build it", {}, async () => reply({ text: "ok" }));
  await run.finished;
  await query("DELETE FROM run_events WHERE run_id = $1", [run.id]);
  await query("DELETE FROM messages WHERE run_id = $1 AND role = 'assistant'", [run.id]);
  for (let i = 0; i < turns; i++) await query("INSERT INTO messages (conversation_id, run_id, role, content, tool_calls) VALUES ($1, $2, 'assistant', 'Working', $3)", [run.conversationId, run.id, JSON.stringify([{ id: `t${i}`, name: "list_projects", arguments: "{}" }])]);
  await query("INSERT INTO run_events (run_id, type, data) VALUES ($1, 'tool_start', $2)", [run.id, JSON.stringify({ id: "t0", label: "Writing a file" })]);
  await query("UPDATE runs SET status = 'running', finished_at = NULL WHERE id = $1", [run.id]);
  return run;
}

describe("work that a restart cut short", () => {
  it("goes on by itself, knows what happened, and closes what was left open", async () => {
    const run = await cutShort();
    let asked: Request | undefined;
    const work = await resumeRuns(async (r) => { asked = structuredClone({ ...r, signal: undefined, onText: undefined }); return reply({ text: "Finished." }); });
    expect(work).toHaveLength(1);
    await Promise.all(work);
    expect(asked!.messages.at(-1)!.content).toContain("CAD restarted");
    expect(asked!.messages.some((m) => m.role === "assistant" && m.toolCalls?.length)).toBe(false);
    expect((await one<{ status: string }>("SELECT status FROM runs WHERE id = $1", [run.id]))!.status).toBe("done");
    expect(JSON.stringify(await transcript(ada.id, run.conversationId))).toContain("CAD restarted while this was going on");
    expect(await resumeRuns(async () => reply({ text: "no" }))).toHaveLength(0);
  });
  it("counts the turns from before, so a restart gives no endless work", async () => {
    const run = await cutShort(300);
    await Promise.all(await resumeRuns(async () => { throw new Error("must not be asked"); }));
    expect(await one("SELECT status, error FROM runs WHERE id = $1", [run.id])).toMatchObject({ status: "failed", error: expect.stringContaining("300 turns") });
  });
});
