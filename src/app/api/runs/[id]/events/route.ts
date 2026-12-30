import { z } from "zod";
import { one, query } from "@/lib/db";
import { refuse } from "@/lib/http";
import { currentUser } from "@/lib/session";

/** Replays what a run has done so far, then follows it. Closing the page only ends the following. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return refuse(401, "Sign in again to continue.");
  const id = z.uuid().safeParse((await params).id);
  const find = () => one<{ status: string; error: string | null }>("SELECT status, error FROM runs WHERE id = $1 AND user_id = $2", [id.data, user.id]);
  if (!id.success || !(await find())) return refuse(404, "This run does not exist.");

  let after = Number(request.headers.get("last-event-id")) || 0;
  let open = true;
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (type: string, data: unknown, eventId?: number) => controller.enqueue(encoder.encode(`${eventId ? `id: ${eventId}\n` : ""}event: ${type}\ndata: ${JSON.stringify(data)}\n\n`));
      try {
        for (let quiet = 0; open; ) {
          // The status is read first, so nothing written before the end can be missed.
          const run = await find();
          const events = await query<{ id: number; type: string; data: unknown }>("SELECT id, type, data FROM run_events WHERE run_id = $1 AND id > $2 ORDER BY id", [id.data, after]);
          if (!open) return;
          for (const e of events) { after = Number(e.id); if (e.type !== "end") send(e.type, e.data, after); }
          if (!run || !["queued", "running"].includes(run.status)) {
            send("end", { status: run?.status ?? "failed", error: run?.error ?? null });
            break;
          }
          quiet = events.length ? 0 : quiet + 1;
          if (quiet % 100 === 99) controller.enqueue(encoder.encode(": still here\n\n"));
          await new Promise((r) => setTimeout(r, 150));
        }
        if (open) controller.close();
      } catch (error) {
        if (open) controller.error(error);
      }
    },
    cancel() { open = false; },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform", "x-accel-buffering": "no" } });
}
