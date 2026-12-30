import { z } from "zod";
import { stopRun } from "@/lib/agent/run";
import { guard, refuse } from "@/lib/http";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await guard(request);
  if (user instanceof Response) return user;
  const id = z.uuid().safeParse((await params).id);
  if (!id.success || !(await stopRun(user.id, id.data))) return refuse(404, "This run is not going any more.");
  return Response.json({ ok: true });
}
