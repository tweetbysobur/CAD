import { query } from "./db";
import { apply, type RunEvent, type Turn } from "./turn";

export async function transcript(userId: string, conversationId: string): Promise<Turn[]> {
  const runs = await query<{ id: string; instruction: string; status: string; error: string | null }>(
    "SELECT id, instruction, status, error FROM runs WHERE user_id = $1 AND conversation_id = $2 ORDER BY created_at", [userId, conversationId]);
  const events = await query<RunEvent & { run_id: string }>(
    "SELECT e.run_id, e.type, e.data FROM run_events e JOIN runs r ON r.id = e.run_id WHERE r.user_id = $1 AND r.conversation_id = $2 ORDER BY e.id", [userId, conversationId]);
  const pictures = await query<{ id: string; run_id: string }>("SELECT id, run_id FROM run_pictures WHERE user_id = $1 AND conversation_id = $2 ORDER BY position", [userId, conversationId]);
  return runs.map((r) => {
    const empty: Turn = { ...r, rules: [], parts: [], pictures: pictures.filter((p) => p.run_id === r.id).map((p) => `/api/inspiration/${p.id}`) };
    // A run that is still going is replayed from its first event by the page.
    return r.status === "running" ? empty : events.filter((e) => e.run_id === r.id && e.type !== "end").reduce(apply, empty);
  });
}
